(function () {
  try {
    var t = localStorage.getItem('urbanflow_theme_v1') || 'dark';
    if (['dark', 'bright', 'mixed'].indexOf(t) === -1) t = 'dark';
    document.documentElement.setAttribute('data-theme', t);
  } catch {}
})();
