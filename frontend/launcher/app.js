// Presentation only: runs before site.js while keeping JS heap minimal for Wobkot.
// Keeps #console, #hud, #hud-fw, and all native exploit APIs untouched.
(function () {
  'use strict';
  var output = document.getElementById('console');
  if (!output || document.getElementById('loader')) return;

  function element(tag, id, parent, text, className) {
    var node = document.createElement(tag);
    if (id) node.id = id;
    if (className) node.className = className;
    if (text) node.textContent = text;
    parent.appendChild(node);
    return node;
  }

  var config = window.WKAL_PAGE || {};
  var loader = element('main', 'loader', document.body);
  var shell = element('section', 'shellCard', loader);

  // Header strip: brand, version, detected firmware, and active engine pill
  var header = element('header', 'topBar', shell);
  var brandWrap = element('div', '', header, '', 'brandWrap');
  var dot = element('span', 'brandPulse', brandWrap);
  dot.setAttribute('aria-hidden', 'true');
  var titleGroup = element('div', '', brandWrap, '', 'titleGroup');
  element('h1', 'brandTitle', titleGroup, 'เจลเบรค');
  element('div', 'brandSub', titleGroup, 'เจลเบรค PS5 ออฟไลน์ • Wobkot Boot');

  var badges = element('div', '', header, '', 'badgeRow');
  var verBadge = element('span', 'verBadge', badges,
    config.version ? 'v' + config.version : 'v1.0', 'pill pill-ver');
  verBadge.title = config.buildTime || '';

  var uaMatch = typeof navigator !== 'undefined' && navigator.userAgent
    ? /PlayStation 5\/(\d+\.\d+)/.exec(navigator.userAgent) : null;
  var fwChip = element('span', 'fwBadge', badges,
    uaMatch ? 'FW ' + uaMatch[1] : 'FW --', 'pill pill-fw');
  var engineChip = element('span', 'engineBadge', badges, 'Engine: Auto', 'pill pill-engine');

  // Visual 5-step pipeline tracker
  var stepsRow = element('div', 'stepsRow', shell);
  var stepNames = ['WebKit', 'Kernel R/W', 'Root', 'elfldr', 'Payloads'];
  var stepEls = [];
  for (var i = 0; i < stepNames.length; i++) {
    stepEls.push(element('div', 'stepPill', stepsRow, stepNames[i]));
  }

  // Progress bar card
  var progress = element('div', 'progressContainer', shell);
  progress.setAttribute('role', 'progressbar');
  progress.setAttribute('aria-valuemin', '0');
  progress.setAttribute('aria-valuemax', '100');
  var bar = element('div', 'progressBar', progress);
  var label = element('div', 'progressLabel', progress);

  // Compact log frame
  var wrapper = element('div', 'logWrapper', shell);
  wrapper.appendChild(output);

  if (config.version) {
    document.title = 'เจลเบรค v' + config.version +
      (config.buildTime ? ' (built ' + config.buildTime + ')' : '');
  }

  var footer = element('div', 'footer', document.body);
  element('div', 'buildInfo', footer, 'เจลเบรค' +
    (config.version ? ' v' + config.version : '') +
    '' +
    (config.buildTime ? ' • Built ' + config.buildTime : ''));
  element('div', 'sourceInfo', footer,
    'เครดิต: Edigax • ufm42 (Wobkot) • itsPLK (Autoloader / Payload Manager / elfldr) • john-tornblom (SDK) • jordyidk (Poops) • soniciso1 & ntfargo (Relapse)');

  var hudFw = document.getElementById('hud-fw');
  if (hudFw) {
    var syncFw = function () {
      var val = (hudFw.textContent || '').trim();
      if (val && val !== 'FW --') fwChip.textContent = val;
    };
    var fwObs = new MutationObserver(syncFw);
    fwObs.observe(hudFw, { childList: true, characterData: true, subtree: true });
    syncFw();
  }

  var percent = 0;
  var activeStep = 0;
  var finished = false;
  var sent = false;

  function setStep(idx, state) {
    if (idx > activeStep) activeStep = idx;
    for (var s = 0; s < stepEls.length; s++) {
      stepEls[s].className = 'stepPill';
      if (state === 'error' && s === activeStep) {
        stepEls[s].className += ' is-error';
      } else if (state === 'done' || s < activeStep) {
        stepEls[s].className += ' is-done';
      } else if (s === activeStep) {
        stepEls[s].className += ' is-active';
      }
    }
  }

  function update(next, message, state, stepIdx) {
    percent = Math.max(percent, next);
    bar.style.width = percent + '%';
    label.textContent = message;
    progress.setAttribute('aria-valuenow', String(percent));
    progress.setAttribute('aria-valuetext', message);
    progress.setAttribute('data-state', state || 'running');
    if (typeof stepIdx === 'number') setStep(stepIdx, state || 'running');
  }
  update(4, 'กำลังเริ่มต้นเจลเบรค...', 'running', 0);

  function readLine(line) {
    var text = line.textContent || '';
    var error = /(?:^|\s)log-(?:error|minus)(?:\s|$)/.test(line.className);
    var summary = /queue finished: \d+\/\d+ completed, (\d+) failed/.exec(text);
    if (summary) {
      finished = true;
      if (Number(summary[1]) !== 0) {
        update(percent, 'ทำงานล้มเหลว ตรวจสอบบันทึกด้านล่าง', 'error', activeStep);
      } else {
        update(100, sent ? 'เจลเบรคพร้อมใช้งานแล้ว' : 'เสร็จสมบูรณ์', 'done', 4);
      }
      return;
    }
    if (/queue stopped:/.test(text)) {
      finished = true;
      if (error) {
        update(percent, 'หยุดทำงานเนื่องจากเกิดข้อผิดพลาด', 'error', activeStep);
      } else if (/ELF loader is already accepting connections|already active on 127\.0\.0\.1:9021/i.test(text)) {
        engineChip.textContent = 'Engine: Active';
        update(100, 'เครื่องเจลเบรคอยู่แล้ว (elfldr ทำงานอยู่)', 'done', 4);
      } else {
        update(percent, 'หยุดทำงาน ตรวจสอบบันทึกด้านล่าง', 'stopped', activeStep);
      }
      return;
    }
    if (error) {
      update(percent, 'เกิดข้อผิดพลาด ดูบันทึกด้านล่าง', 'error', activeStep);
      return;
    }
    if (finished) return;

    if (/relapse\.js/i.test(text) || /Wobkot Relapse/i.test(text)) {
      engineChip.textContent = 'Engine: Relapse';
    } else if (/poops\.js|selected .*poops/i.test(text)) {
      engineChip.textContent = 'Engine: Poops';
    }

    if (/Autoload: sent \d+ bytes/.test(text)) {
      sent = true;
      update(98, 'กำลังเปิด payload ขั้นสุดท้าย...', 'running', 4);
    } else if (/Staging and sending|Autoload: staging/i.test(text)) {
      update(94, 'กำลังส่ง autoload payload...', 'running', 4);
    } else if (/Wobkot Relapse completed|Created bin thread|kernel exploit complete, we are root/i.test(text)) {
      update(88, 'elfldr พร้อมใช้งานที่พอร์ต 9021...', 'running', 3);
    } else if (/Achieved jailbreak|ps9_stage4.*PASS/i.test(text)) {
      update(78, 'พร้อมใช้งาน Root และ Sandbox escape...', 'running', 2);
    } else if (/Achieved (?:unrestricted kernel RW|kernel ARW)|ps8_stage3.*PASS/i.test(text)) {
      update(62, 'ปลดล็อก Kernel R/W แล้ว...', 'running', 1);
    } else if (/Wobkot Relapse|===RELAPSE===|kernel exploit starting|selected .*poops/i.test(text)) {
      update(40, 'กำลังรัน kernel exploit...', 'running', 1);
    } else if (/Wobkot userland ready|Achieved ROP/i.test(text)) {
      update(28, 'Userland ROP พร้อมแล้ว...', 'running', 0);
    } else if (/Achieved ARW/i.test(text)) {
      update(18, 'กำลังเตรียมหน่วยความจำ WebKit...', 'running', 0);
    } else if (/Starting Wobkot userland/i.test(text)) {
      update(10, 'กำลังเริ่ม WebKit exploit...', 'running', 0);
    } else {
      var stage = /\bSTAGE\s*([0-5])\b/i.exec(text);
      if (stage) update(40 + Number(stage[1]) * 9, 'กำลังรัน kernel exploit (ขั้นที่ ' + stage[1] + ')...', 'running', 1);
    }
  }

  var observer = new MutationObserver(function (records) {
    var changed = [];
    function remember(node) {
      if (node.nodeType !== 1) node = node.parentNode;
      while (node && node.parentNode !== output) node = node.parentNode;
      if (node && changed.indexOf(node) < 0) changed.push(node);
    }
    records.forEach(function (record) {
      if (record.target === output) {
        for (var j = 0; j < record.addedNodes.length; j++) remember(record.addedNodes[j]);
      } else {
        remember(record.target);
      }
    });
    changed.forEach(readLine);
    while (output.children.length > 80) output.removeChild(output.firstElementChild);
    wrapper.scrollTop = wrapper.scrollHeight;
  });
  observer.observe(output, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
}());
