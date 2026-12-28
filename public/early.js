/* Runs before the page is drawn, so saved reading settings never flash. */
(function () {
  var root = document.documentElement;
  try {
    var s = JSON.parse(localStorage.getItem('md-reading') || '{}');
    if (/^(115|130|150)$/.test(s.size)) root.dataset.size = s.size;
    ['contrast', 'calm', 'links', 'font', 'space'].forEach(function (k) { if (s[k] === true) root.dataset[k] = ''; });
  } catch (e) { /* storage is blocked: the page looks normal */ }
})();
