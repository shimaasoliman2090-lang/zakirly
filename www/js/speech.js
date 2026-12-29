// القراءة بالصوت: إضافة Capacitor TextToSpeech في الـ APK، وصوت المتصفح كبديل
var Speech = (function () {
  var token = 0, active = null, label = '';
  var LANG = { en: 'en-US', de: 'de-DE', ar: 'ar-SA' };

  function plugin() { return window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.TextToSpeech; }
  function rate() { return state.slow ? 0.65 : 0.95; }

  function say(text, lang) {
    var l = LANG[lang] || lang || 'en-US', p = plugin();
    if (p) return p.speak({ text: text, lang: l, rate: rate(), pitch: 1.0, volume: 1.0 });
    if (!('speechSynthesis' in window)) return Promise.reject({ code: 'nospeech' });
    return new Promise(function (res, rej) {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = l;
      u.rate = rate();
      u.onend = res;
      u.onerror = function (e) { (e.error === 'canceled' || e.error === 'interrupted') ? res() : rej(e); };
      speechSynthesis.speak(u);
    });
  }

  function reset() { if (active) { active.textContent = label; active = null; } }

  function stop() {
    token++;
    reset();
    try {
      var p = plugin();
      if (p) { var r = p.stop(); if (r && r.catch) r.catch(function () {}); }
      else if (window.speechSynthesis) speechSynthesis.cancel();
    } catch (e) {}
  }

  async function run(items, btn) {
    stop();
    var my = token;
    if (btn) { active = btn; label = btn.textContent; btn.textContent = '⏹️ إيقاف'; }
    for (var i = 0; i < items.length; i++) {
      if (my !== token) return;
      if (items[i].cb) items[i].cb();
      try { await say(items[i].text, items[i].lang); }
      catch (e) {
        if (my !== token) return;
        showMsg('err', 'القراءة بالصوت مش متاحة على الجهاز ده. اتأكد إن صوت النطق (Text-to-speech) متثبّت.');
        break;
      }
    }
    if (my === token) reset();
  }

  return {
    toggle: function (items, btn) { if (active === btn) { stop(); return; } run(items, btn); },
    once: function (text, lang) { run([{ text: text, lang: lang }], null); },
    stop: stop
  };
})();

// عناصر القراءة حسب اختيار اللغة (إنجليزي أولًا ثم عربي)
function speechPairs(out, en, ar) {
  if (en && state.voice !== 'ar') out.push({ text: en, lang: 'en' });
  if (ar && state.voice !== 'en') out.push({ text: ar, lang: 'ar' });
}

function lessonItems(r) {
  var out = [];
  speechPairs(out, r.title_en, r.title);
  var secs = r.sections || [{ points: (r.points || []).map(function (p) { return { ar: p }; }) }];
  secs.forEach(function (s) {
    speechPairs(out, s.heading_en, s.heading);
    (s.points || []).forEach(function (p) { speechPairs(out, p.en, p.ar); });
  });
  return out;
}

function qaItems(a) {
  var out = [];
  speechPairs(out, a.answer_en, a.answer);
  speechPairs(out, a.explain_en, a.explain);
  return out;
}

function wordLang(x) {
  if (x.lang === 'en' || x.lang === 'de' || x.lang === 'ar') return x.lang;
  if (/[\u0600-\u06FF]/.test(x.word || '')) return 'ar';
  return state.subject === 'de' ? 'de' : 'en';
}
