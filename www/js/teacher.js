// المعلّم يشرح الدرس للطفل خطوة خطوة (نص + صوت)
function initTeacher() {
  $('teach').onclick = teach;
  $('tprev').onclick = function () { Speech.stop(); showStep(state.teach.i - 1); };
  $('tnext').onclick = function () { Speech.stop(); showStep(state.teach.i + 1); };
  $('tsay').onclick = function () {
    var T = state.teach;
    if (T) Speech.toggle(stepItems(T.steps[T.i]), $('tsay'));
  };
  $('tall').onclick = function () {
    var T = state.teach;
    if (T) Speech.toggle(teachItems(T.steps, showStep), $('tall'));
  };
}

async function teach() {
  var b = $('teach'), old = b.textContent;
  $('err').hidden = true;
  b.disabled = true;
  b.innerHTML = 'المعلّم بيجهّز الشرح<span class="spin"></span>';
  try {
    var r = await askAI(teachPrompt(state.subject, state.age), state.blobs);
    if (buildTeacher(r)) { Store.saveField('teach', r, { title: r.title, title_en: r.title_en }); renderHistory(); }
  } catch (x) { showMsg('err', errText(x)); }
  b.disabled = false;
  b.textContent = old;
}

function buildTeacher(r, quiet) {
  if (!r || !Array.isArray(r.steps) || !r.steps.length) {
    showMsg('err', 'مقدرتش أقرأ الدرس. صوّر الصفحة تاني بإضاءة أحسن.');
    return false;
  }
  var steps = r.steps.slice();
  if (r.recap_en || r.recap_ar) {
    steps.push({ emoji: '🎉', en: r.recap_en, ar: r.recap_ar, think_en: r.challenge_en, think_ar: r.challenge_ar });
  }
  Speech.stop();
  state.teach = { r: r, steps: steps, i: 0 };
  var t = $('ttitle');
  t.textContent = '';
  if (r.title_en) el(t, 'div', 'en', r.title_en);
  el(t, 'div', null, r.title || '');
  $('tcard').hidden = false;
  showStep(0);
  if (!quiet) $('tcard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  return true;
}

function showStep(i) {
  var T = state.teach;
  if (!T) return;
  i = Math.max(0, Math.min(T.steps.length - 1, i));
  T.i = i;
  var s = T.steps[i];
  $('tprog').textContent = 'الخطوة ' + (i + 1) + ' من ' + T.steps.length;
  $('tbar').style.width = ((i + 1) / T.steps.length * 100) + '%';
  var box = $('tstep');
  box.textContent = '';
  el(box, 'div', 'emo', s.emoji || '📘');
  if (s.en) el(box, 'p', 'en tbig', s.en);
  if (s.ar) el(box, 'p', 'tbig', s.ar);
  if (s.example_en || s.example_ar) {
    var ex = el(box, 'div', 'box ex');
    el(ex, 'b', null, '💡 Example • مثال');
    if (s.example_en) el(ex, 'div', 'en', s.example_en);
    if (s.example_ar) el(ex, 'div', null, s.example_ar);
  }
  if (s.think_en || s.think_ar) {
    var th = el(box, 'div', 'box th');
    el(th, 'b', null, (i === T.steps.length - 1 && s.emoji === '🎉') ? '🏆 Challenge • تحدّي' : '🤔 Think with me • فكّر معايا');
    if (s.think_en) el(th, 'div', 'en', s.think_en);
    if (s.think_ar) el(th, 'div', null, s.think_ar);
  }
  $('tprev').disabled = i === 0;
  $('tnext').disabled = i === T.steps.length - 1;
}

// عناصر القراءة بالصوت لخطوة واحدة
function stepItems(s) {
  var out = [];
  speechPairs(out, s.en, s.ar);
  speechPairs(out, s.example_en && 'For example. ' + s.example_en, s.example_ar && 'مثال. ' + s.example_ar);
  speechPairs(out, s.think_en && 'Think with me. ' + s.think_en, s.think_ar && 'فكّر معايا. ' + s.think_ar);
  return out;
}

// الدرس كله: الصفحة بتتنقل مع الصوت
function teachItems(steps, onStep) {
  var all = [];
  steps.forEach(function (s, i) {
    var its = stepItems(s);
    if (its.length) its[0].cb = function () { onStep(i); };
    all = all.concat(its);
  });
  return all;
}
