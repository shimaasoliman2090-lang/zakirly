// دروسي السابقة: عرض وبحث وفلتر وفتح وتغيير اسم وحذف ونسخة احتياطية
function initHistory() {
  var f = $('hfilter');
  [['all', 'الكل']].concat(['ar', 'en', 'de', 'sci', 'math', 'auto'].map(function (k) { return [k, SUBJECTS[k]]; })).forEach(function (p) {
    var b = el(f, 'button', p[0] === 'all' ? 'on' : null, p[1]);
    b.dataset.f = p[0];
    b.onclick = function () { state.hf = p[0]; selectSeg('hfilter', 'f', p[0]); renderHistory(); };
  });
  $('hsearch').oninput = function () { state.hq = this.value; renderHistory(); };
  $('hexport').onclick = exportLessons;
  $('himport').onclick = function () { $('hfile').click(); };
  $('hfile').onchange = async function (e) {
    var file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      var n = Store.importJson(await file.text());
      hmsg(n ? 'تم استرجاع ' + n + ' درس ✅' : 'مفيش دروس جديدة في الملف ده.');
      renderHistory();
    } catch (x) { hmsg('الملف ده مش نسخة احتياطية صحيحة.'); }
  };
  renderHistory();
}

function hmsg(m) { var e = $('hmsg'); e.textContent = m; e.hidden = false; }

function fmtDate(r) {
  if (r.d) { try { return new Date(r.d).toLocaleDateString('ar-EG'); } catch (e) {} }
  return r.dl || '';
}

function searchText(r) {
  var t = [r.title, r.title_en], s = r.sum;
  if (s) {
    t.push(s.title, s.title_en);
    (s.sections || []).forEach(function (x) {
      t.push(x.heading, x.heading_en);
      (x.points || []).forEach(function (p) { t.push(p.en, p.ar); });
    });
    (s.points || []).forEach(function (p) { if (typeof p === 'string') t.push(p); });
    (s.words || []).forEach(function (w) { t.push(w.word, w.meaning); });
  }
  return t.filter(Boolean).join(' ').toLowerCase();
}

function renderHistory() {
  var all = Store.load(), h = $('hist');
  h.textContent = '';
  $('hcount').textContent = all.length ? '(' + all.length + ')' : '';
  var q = (state.hq || '').trim().toLowerCase();
  var list = all.filter(function (r) {
    if (state.hf !== 'all' && (r.subject || 'auto') !== state.hf) return false;
    return !q || searchText(r).indexOf(q) >= 0;
  });
  if (!list.length) {
    el(h, 'div', 'sub', all.length ? 'مفيش نتائج.' : 'مفيش دروس محفوظة لسه. لخّصي أول درس وهيظهر هنا.');
    return;
  }
  list.forEach(function (r) { historyRow(h, r); });
}

function historyRow(h, r) {
  var d = el(h, 'div', 'hrow');
  var tt = el(d, 'div', 'hrow-t');
  el(tt, 'b', null, r.title || 'درس');
  if (r.title_en) el(tt, 'div', 'en sub', r.title_en);
  var badges = [];
  if (r.sum) badges.push('📝 ملخّص');
  if (r.teach) badges.push('🧑‍🏫 شرح');
  if (r.qa && r.qa.length) badges.push('❓ أسئلة ' + r.qa.length);
  el(d, 'div', 'sub', [fmtDate(r), SUBJECTS[r.subject || 'auto']].filter(Boolean).join(' • ') + '   ' + badges.join(' '));

  var btns = el(d, 'div', 'trow');
  el(btns, 'button', 'opt', '📂 فتح').onclick = function () { openLesson(r.id); };
  var rn = el(btns, 'button', 'opt', '✏️');
  rn.title = 'تغيير الاسم';
  rn.onclick = function () { renameRow(tt, r); };
  var del = el(btns, 'button', 'opt', '🗑️');
  del.title = 'حذف';
  del.onclick = function () {
    if (del.dataset.arm) {
      Store.remove(r.id);
      if (state.curId === r.id) state.curId = null;
      renderHistory();
      return;
    }
    del.dataset.arm = '1';
    del.textContent = 'تأكيد الحذف؟';
    setTimeout(function () { if (del.isConnected) { del.dataset.arm = ''; del.textContent = '🗑️'; } }, 3000);
  };
}

function renameRow(tt, r) {
  tt.textContent = '';
  var inp = el(tt, 'input', 'rn');
  inp.value = r.title || '';
  inp.maxLength = 80;
  var ok = el(tt, 'button', 'opt', 'حفظ الاسم');
  function done() { var v = inp.value.trim(); if (v) Store.rename(r.id, v); renderHistory(); }
  ok.onclick = done;
  inp.onkeydown = function (e) { if (e.key === 'Enter') done(); if (e.key === 'Escape') renderHistory(); };
  inp.focus();
}

// فتح درس محفوظ بكل أجزائه (الملخّص والشرح المبسّط وحلّ الأسئلة)
function openLesson(id) {
  var rec = Store.get(id);
  if (!rec) return;
  Speech.stop();
  state.curId = id;
  state.blobs = [];
  state.qblobs = [];
  ['th', 'qth'].forEach(function (i) { $(i).textContent = ''; });
  ['go', 'teach', 'qgo'].forEach(function (i) { $(i).disabled = true; });
  $('err').hidden = true;
  $('qerr').hidden = true;
  state.subject = rec.subject || 'auto';
  selectSeg('subject', 's', state.subject);

  if (rec.sum) render(rec.sum, true); else $('out').hidden = true;
  if (rec.teach) buildTeacher(rec.teach, true); else { $('tcard').hidden = true; state.teach = null; }
  if (rec.qa && rec.qa.length) renderQA({ answers: rec.qa }, true); else $('qout').textContent = '';
  (rec.sum ? $('out') : $('tcard')).scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function exportLessons() {
  if (!Store.load().length) { hmsg('مفيش دروس تتصدّر.'); return; }
  var json = Store.exportJson();
  var name = 'zakerly-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  var C = window.Capacitor && Capacitor.Plugins;
  if (C && C.Filesystem && C.Share) {            // داخل الـ APK
    try {
      var r = await C.Filesystem.writeFile({ path: name, data: json, directory: 'CACHE', encoding: 'utf8' });
      await C.Share.share({ title: 'نسخة احتياطية - ذاكرلي', url: r.uri, dialogTitle: 'احفظي النسخة الاحتياطية' });
      hmsg('جاهزة. احفظيها في Drive أو أرسليها لنفسك ✅');
    } catch (e) {
      if (!/cancel/i.test(String((e && e.message) || e))) hmsg('تعذّر إنشاء النسخة الاحتياطية.');
    }
    return;
  }
  var a = document.createElement('a');           // المتصفح
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  hmsg('اتنزّلت النسخة الاحتياطية ✅');
}
