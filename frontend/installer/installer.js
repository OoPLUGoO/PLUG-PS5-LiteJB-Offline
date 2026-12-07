(function () {
  'use strict';
  var status = document.getElementById('status');
  var repair = document.getElementById('repair');
  var cache = window.applicationCache;
  var installing = false;
  var failed = false;
  var downloading = false;
  var version = (document.body && document.body.getAttribute('data-version')) || '';
  var progress = document.getElementById('progress');
  var percent = document.getElementById('percent');
  var cacheReady = false;
  var detail = document.getElementById('detail');
  var progressBar = document.getElementById('progressBar');
  var logContainer = document.getElementById('logContainer');
  var repairOverlay = document.getElementById('cacheCorruptOverlay');
  var logPos = 0;
  var logXhr = null;
  var logsStopped = false;

  function setProgress(value) {
    progress.className = '';
    progress.setAttribute('aria-valuenow', value);
    progressBar.style.webkitTransform = 'scaleX(' + value / 100 + ')';
    progressBar.style.transform = 'scaleX(' + value / 100 + ')';
    percent.textContent = value + '%';
  }

  function appendLog(message) {
    logContainer.hidden = false;
    logContainer.textContent += message;
    logContainer.scrollTop = logContainer.scrollHeight;
  }

  function stopLogs() {
    logsStopped = true;
    if (logXhr) logXhr.abort();
  }

  function pollLogs() {
    if (logsStopped) return;
    logXhr = new XMLHttpRequest();
    logXhr.open('GET', '/logs?pos=' + logPos, true);
    logXhr.timeout = 5000;
    logXhr.onload = function () {
      if (logsStopped) return;
      if (logXhr.status === 200) {
        if (logXhr.responseText) appendLog(logXhr.responseText);
        var nextPos = parseInt(logXhr.getResponseHeader('X-Log-Pos'), 10);
        if (!isNaN(nextPos)) logPos = nextPos;
      }
      setTimeout(pollLogs, logXhr.status === 200 ? 100 : 1000);
    };
    logXhr.onerror = logXhr.ontimeout = function () {
      if (!logsStopped) setTimeout(pollLogs, 1000);
    };
    logXhr.send();
  }

  document.getElementById('cancelRepair').onclick = function () {
    repairOverlay.hidden = true;
  };

  var match = /PlayStation 5\/(\d+\.\d+)/.exec(navigator.userAgent);
  var params = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search) : null;
  var fwArg = params ? params.get('fw') : null;
  if (!match && fwArg) {
    match = ['PlayStation 5/' + fwArg, fwArg];
  }
  var fw = match ? parseFloat(match[1]) : 0;
  var hasWobkot = fw >= 3.00 && fw <= 13.60;
  var unsupported = !!match && !hasWobkot;

  function fail(message, offerRepair) {
    failed = true;
    stopLogs();
    status.textContent = message;
    status.className = 'error';
    detail.textContent = '';
    progress.className = 'error';
    logContainer.className = 'error';
    repair.hidden = offerRepair === false;
    repairOverlay.hidden = repair.hidden;
    if (!repair.hidden) repair.focus();
  }

  function install() {
    if (failed || cacheReady || installing) return;
    cacheReady = true;
    installing = true;
    setProgress(100);
    status.textContent = 'กำลังติดตั้งไอคอน เจลเบรค...';
    detail.textContent = 'ตรวจสอบแคชออฟไลน์เรียบร้อย กำลังสร้างทางลัดบนหน้าหลัก...';
    fetch('/app/' + version + '/__complete__')
      .then(function (response) { return response.text(); })
      .then(function (marker) {
        if (marker.trim() !== version) throw new Error('แคชไม่สมบูรณ์ กรุณารันตัวติดตั้งอีกครั้ง');
        return fetch('/install');
      })
      .then(function (response) {
        if (!response.ok) throw new Error('ติดตั้งไม่สำเร็จ กรุณารันตัวติดตั้งอีกครั้ง');
        try {
          window.localStorage.removeItem('wkal_pending');
          window.localStorage.removeItem('wkal_exploit');
        } catch (error) { }
        stopLogs();
        status.textContent = 'ติดตั้งสำเร็จแล้ว';
        status.className = 'success';
        progress.className = 'success';
        detail.textContent = 'รีบูตเครื่อง 1 ครั้ง แล้วเปิด "เจลเบรค" จากหน้าหลัก PS5 ได้เลย (ปิดหน้านี้ได้)';
      })
      .catch(function (error) { fail(error.message); });
  }

  repair.onclick = function () {
    if (!confirm('ต้องการล้างข้อมูล WebKit แล้วลองติดตั้งใหม่หรือไม่?')) return;
    stopLogs();
    repair.disabled = true;
    status.textContent = 'กำลังล้างข้อมูล WebKit...';
    document.getElementById('repairMessage').textContent = status.textContent;
    fetch('/clear-webkit-data').then(function (response) {
      if (!response.ok) throw new Error('ไม่สามารถล้างข้อมูล WebKit ได้ กรุณารันตัวติดตั้งอีกครั้ง');
      status.textContent = 'ล้างข้อมูล WebKit แล้ว ตัวติดตั้งจะเปิดหน้านี้ใหม่อีกครั้ง';
      document.getElementById('repairMessage').textContent = status.textContent;
    }).catch(function (error) {
      status.textContent = error.message;
      document.getElementById('repairMessage').textContent = error.message;
      repair.disabled = false;
    });
  };

  if (unsupported) {
    status.textContent = 'เฟิร์มแวร์ไม่รองรับ: ' + match[1];
    status.className = 'error';
    detail.textContent = 'รองรับเฟิร์มแวร์ 3.00–13.60 (Wobkot Relapse และ Poops)';
    progress.hidden = true;
    percent.hidden = true;
    fetch('/exit').catch(function () { });
    return;
  }

  if (!cache) {
    status.textContent = 'เบราว์เซอร์นี้ไม่รองรับ AppCache ออฟไลน์';
    detail.textContent = '';
    progress.hidden = true;
    return;
  }

  pollLogs();
  cache.addEventListener('downloading', function () {
    downloading = true;
    appendLog('[AppCache] กำลังดาวน์โหลดไฟล์ออฟไลน์เจลเบรค...\n');
  });
  cache.addEventListener('progress', function (event) {
    if (failed || cacheReady) return;
    if (event.total > 0) {
      var value = Math.min(99, Math.round(event.loaded * 100 / event.total));
      setProgress(value);
    } else {
      progress.removeAttribute('aria-valuenow');
      progress.className = 'indeterminate';
      progressBar.style.webkitTransform = 'scaleX(1)';
      progressBar.style.transform = 'scaleX(1)';
      percent.textContent = 'Downloading...';
    }
  });
  cache.addEventListener('cached', function () { downloading = false; install(); });
  cache.addEventListener('noupdate', function () { downloading = false; install(); });
  cache.addEventListener('updateready', function () {
    if (installing || failed || cacheReady) return;
    downloading = false;
    if (cache.status === cache.UPDATEREADY) {
      try { cache.swapCache(); } catch (error) { /* already the active cache */ }
    }
    install();
  });
  cache.addEventListener('error', function () {
    if (failed || cacheReady || installing) return;
    if (downloading) fail('ดาวน์โหลดแคชล้มเหลว กรุณารันตัวติดตั้งอีกครั้งหรือล้างข้อมูล WebKit');
    else fail('ไม่สามารถตรวจสอบแคชออฟไลน์ได้ กรุณารันตัวติดตั้งอีกครั้ง', false);
  });
  cache.addEventListener('obsolete', function () {
    if (failed || cacheReady || installing) return;
    status.textContent = 'manifest แคชถูกแทนที่แล้ว กรุณารันตัวติดตั้งอีกครั้งเพื่อให้เสร็จสมบูรณ์';
  });
  setTimeout(function () {
    if (!cacheReady && !failed) {
      status.textContent = 'การแคชใช้เวลานานผิดปกติ';
      detail.textContent = 'กรุณาเปิดหน้านี้ทิ้งไว้ หรือรันตัวติดตั้งอีกครั้ง';
    }
  }, 120000);
})();
