// تخزين الدروس على الجهاز (آخر 50 درس) + نسخة احتياطية
var Store = (function () {
  var KEY = 'lessons_v2', MAX = 50;

  function save(list) {
    list.length = Math.min(list.length, MAX);
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  }

  // ترحيل الدروس المحفوظة بالنسخة القديمة
  function migrate() {
    var out = [];
    try {
      var old = JSON.parse(localStorage.getItem('lessons') || '[]');
      out = old.filter(function (x) { return x && x.r; }).map(function (x, i) {
        return { id: 'm' + i + Date.now().toString(36), d: null, dl: x.d, title: x.r.title || 'درس', title_en: x.r.title_en || '', subject: 'auto', sum: x.r, teach: null, qa: [] };
      });
      if (out.length) save(out);
    } catch (e) {}
    return out;
  }

  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (Array.isArray(v)) return v;
    } catch (e) {}
    return migrate();
  }

  function get(id) { return load().filter(function (x) { return x.id === id; })[0] || null; }

  function keyOf(a) { return String(a.n || '') + '|' + String(a.question || ''); }

  // يحفظ جزء (sum / teach / qa) في الدرس الحالي، وينشئه لو مش موجود
  function saveField(field, value, meta) {
    meta = meta || {};
    var list = load(), rec = null;
    if (state.curId) rec = list.filter(function (x) { return x.id === state.curId; })[0] || null;
    if (!rec) {
      rec = { id: 'l' + Date.now().toString(36) + Math.floor(Math.random() * 1000), d: new Date().toISOString(),
        subject: state.subject, title: meta.title || 'درس', title_en: meta.title_en || '', sum: null, teach: null, qa: [] };
      list.unshift(rec);
      state.curId = rec.id;
    }
    if (field === 'qa') {
      var cur = rec.qa || [];
      (value || []).forEach(function (a) {
        var k = keyOf(a), at = -1;
        cur.forEach(function (x, i) { if (keyOf(x) === k) at = i; });
        if (at >= 0) cur[at] = a; else cur.push(a);
      });
      rec.qa = cur;
    } else {
      rec[field] = value;
    }
    if (!rec.renamed && meta.title) { rec.title = meta.title; rec.title_en = meta.title_en || rec.title_en || ''; }
    if (!save(list)) {
      showMsg('err', 'مقدرتش أحفظ الدرس (مساحة التخزين ممتلئة). اعملي نسخة احتياطية واحذفي دروس قديمة.');
      return null;
    }
    return rec;
  }

  function remove(id) { save(load().filter(function (x) { return x.id !== id; })); }

  function rename(id, title) {
    var list = load();
    list.forEach(function (x) { if (x.id === id) { x.title = title; x.renamed = true; } });
    save(list);
  }

  function exportJson() { return JSON.stringify({ app: 'zakerly', v: 2, lessons: load() }); }

  // يرجّع عدد الدروس الجديدة اللي اتضافت
  function importJson(text) {
    var o = JSON.parse(text);
    var arr = Array.isArray(o) ? o : o && o.lessons;
    if (!Array.isArray(arr)) throw new Error('bad file');
    var list = load(), ids = {}, added = 0;
    list.forEach(function (x) { ids[x.id] = 1; });
    arr.forEach(function (x) {
      if (!x || typeof x.id !== 'string' || ids[x.id] || !(x.sum || x.teach || (x.qa && x.qa.length))) return;
      ids[x.id] = 1;
      list.push({ id: x.id, d: x.d || null, dl: x.dl || null, title: String(x.title || 'درس'), title_en: String(x.title_en || ''),
        subject: SUBJECTS[x.subject] ? x.subject : 'auto', renamed: !!x.renamed,
        sum: x.sum || null, teach: x.teach || null, qa: Array.isArray(x.qa) ? x.qa : [] });
      added++;
    });
    list.sort(function (a, b) { return String(b.d || '').localeCompare(String(a.d || '')); });
    if (!save(list)) throw new Error('quota');
    return added;
  }

  return { load: load, get: get, saveField: saveField, remove: remove, rename: rename, exportJson: exportJson, importJson: importJson };
})();
