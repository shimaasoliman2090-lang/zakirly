// أدوات مشتركة + حالة التطبيق
var state = { mode: 'kid', subject: 'auto', age: '8-10', teach: null, curId: null, hf: 'all', hq: '', voice: 'both', slow: false, last: null, blobs: [], qblobs: [] };

function $(id) { return document.getElementById(id); }

function el(parent, tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}

function showMsg(id, msg) { var e = $(id); e.textContent = msg; e.hidden = false; }

function errText(x) {
  var c = x && x.code;
  if (c === 'config') return 'لسه ما ظبطتش رابط الخادم. افتح js/config.js وحط API_URL و APP_KEY.';
  if (c === 'rate_limited') return 'استنّى شوية وجرّب تاني.';
  if (c === 'network') return 'مفيش اتصال بالإنترنت. اتأكد من النت وجرّب تاني.';
  return 'حصلت مشكلة. جرّب صورة أوضح أو حاول مرة تانية.';
}

// تصغير الصورة قبل الإرسال (أسرع وأرخص)
async function shrink(file) {
  var bmp = await createImageBitmap(file);
  var s = Math.min(1, 1500 / Math.max(bmp.width, bmp.height));
  var c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(function (r) { c.toBlob(r, 'image/jpeg', 0.82); });
}

function blobToB64(blob) {
  return new Promise(function (res, rej) {
    var r = new FileReader();
    r.onload = function () { res(String(r.result).split(',')[1]); };
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

// أسماء المواد
var SUBJECTS = { ar: 'عربي', en: 'إنجليزي', de: 'ألماني', sci: 'علوم', math: 'رياضيات', auto: 'أخرى' };

function selectSeg(id, attr, val) {
  document.querySelectorAll('#' + id + ' button').forEach(function (x) { x.classList.toggle('on', x.dataset[attr] === val); });
}
