// نقطة البداية: ربط الأزرار وتشغيل التطبيق
document.querySelectorAll('#mode button').forEach(function (b) {
  b.onclick = function () {
    state.mode = b.dataset.m;
    document.querySelectorAll('#mode button').forEach(function (x) { x.classList.toggle('on', x === b); });
  };
});

document.querySelectorAll('#subject button').forEach(function (b) {
  b.onclick = function () {
    state.subject = b.dataset.s;
    document.querySelectorAll('#subject button').forEach(function (x) { x.classList.toggle('on', x === b); });
  };
});

document.querySelectorAll('#voice button').forEach(function (b) {
  b.onclick = function () {
    state.voice = b.dataset.v;
    document.querySelectorAll('#voice button').forEach(function (x) { x.classList.toggle('on', x === b); });
  };
});
$('slow').onclick = function () { state.slow = !state.slow; this.classList.toggle('sel', state.slow); };
$('say').onclick = function () { if (state.last) Speech.toggle(lessonItems(state.last), $('say')); };
document.addEventListener('visibilitychange', function () { if (document.hidden) Speech.stop(); });

$('pr').onclick = function () {
  if (window.AndroidPrint) { AndroidPrint.print(); return; }   // أندرويد (native/MainActivity.java)
  try { window.print(); } catch (e) {}
  $('prh').hidden = false;
};

document.querySelectorAll('#age button').forEach(function (b) {
  b.onclick = function () {
    state.age = b.dataset.a;
    document.querySelectorAll('#age button').forEach(function (x) { x.classList.toggle('on', x === b); });
  };
});

initTeacher();
initSummary();
initQA();
initHistory();

if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
  navigator.serviceWorker.register('service-worker.js').catch(function () {});
}
