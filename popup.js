// YouTube Ad Blocker - Popup Script

(function () {
  'use strict';

  const skippedEl = document.getElementById('skipped-count');
  const blockedEl = document.getElementById('blocked-count');
  const resetBtn = document.getElementById('reset-btn');

  function loadStats() {
    chrome.runtime.sendMessage({ type: 'GET_STATS' }, (response) => {
      if (chrome.runtime.lastError || !response) return;
      const { stats } = response;
      skippedEl.textContent = format(stats.skipped || 0);
      blockedEl.textContent = format(stats.blocked || 0);
    });
  }

  function format(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return String(n);
  }

  resetBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'RESET_STATS' }, () => {
      skippedEl.textContent = '0';
      blockedEl.textContent = '0';
    });
  });

  loadStats();
})();
