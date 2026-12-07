(function () {
  'use strict';
  var body = document.body;
  var version = (body && body.getAttribute('data-version')) || '';
  var appDir = (body && body.getAttribute('data-appdir')) || '';
  var base = '/app/' + appDir + '/';

  var match = /PlayStation 5\/(\d+\.\d+)/.exec(navigator.userAgent);
  var params = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search) : null;
  var fwArg = params ? params.get('fw') : null;
  if (!match && fwArg) {
    match = ['PlayStation 5/' + fwArg, fwArg];
  }
  var fw = match ? parseFloat(match[1]) : 0;

  if (match && (fw < 3.00 || fw > 13.60)) {
    document.getElementById('status').textContent = 'Unsupported firmware ' + match[1] + '.';
    return;
  }

  fetch(base + '__complete__').then(function (r) { return r.text(); }).then(function (marker) {
    if (marker.trim() !== version) throw new Error('Cache incomplete');
    var target = base + 'index.html';
    if (fwArg) target += '?fw=' + encodeURIComponent(fwArg);
    location.replace(target);
  }).catch(function () {
    document.getElementById('status').textContent = 'แคชไม่สมบูรณ์ กรุณารันตัวติดตั้งเจลเบรคอีกครั้ง';
  });
})();
