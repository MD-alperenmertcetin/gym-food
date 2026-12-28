// Sayfa çizilmeden önce tema rengini uygular, açılışta renk değişimi görünmez
(function () {
  try {
    var acik = localStorage.getItem('trakTheme') === 'light', kok = document.documentElement;
    kok.classList.toggle('light-theme', acik);
    kok.setAttribute('data-accent', localStorage.getItem('trakAccent') || 'volt');
    kok.style.backgroundColor = acik ? '#f2f4f7' : '#090a0d';
    kok.style.colorScheme = acik ? 'light' : 'dark';
  } catch (e) { /* depolama kapalıysa koyu tema */ }
})();
