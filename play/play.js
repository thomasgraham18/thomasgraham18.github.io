// The code is after the # of the link, so it is never sent to this site. It
// only goes to Banada's own, as the download's code.
(function () {
  'use strict';
  var SETUP = 'https://banadaapp.thomasg.ca/playtest/setup?code=';
  var go = document.getElementById('go');
  var missing = document.getElementById('missing');

  function show() {
    var code = location.hash.slice(1).toUpperCase();
    // Ten of Banada's letters and digits (no 0, O, 1, I), and nothing else.
    var fits = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{10}$/.test(code);
    if (fits) go.href = SETUP + code;
    else go.removeAttribute('href');
    go.hidden = !fits;
    missing.hidden = fits;
  }

  addEventListener('hashchange', show);
  show();

  // A phone or tablet (an iPad says it is a Mac, but has fingers).
  var ua = navigator.userAgent;
  if (/Android|iPhone|iPad|iPod|Mobile/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    document.getElementById('phone').hidden = false;
  }
})();
