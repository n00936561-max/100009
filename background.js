// YouTube Ad Blocker - Service Worker (background.js)
// Handles: stats persistence, badge updates, rule management

'use strict';

// ─── Stats Management ─────────────────────────────────────────────────────

let globalStats = { blocked: 0, skipped: 0 };

chrome.storage.local.get(['stats'], (result) => {
  if (result.stats) globalStats = result.stats;
  updateBadge();
});

function saveStats() {
  chrome.storage.local.set({ stats: globalStats });
}

function updateBadge() {
  const total = globalStats.blocked + globalStats.skipped;
  const text = total > 999 ? '999+' : total > 0 ? String(total) : '';
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: '#cc0000' });
}

// ─── Message Handler ──────────────────────────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'UPDATE_STATS') {
    globalStats.blocked += message.stats.blocked || 0;
    globalStats.skipped += message.stats.skipped || 0;
    saveStats();
    updateBadge();
    sendResponse({ ok: true });
  }

  if (message.type === 'GET_STATS') {
    sendResponse({ stats: globalStats });
  }

  if (message.type === 'RESET_STATS') {
    globalStats = { blocked: 0, skipped: 0 };
    saveStats();
    updateBadge();
    sendResponse({ ok: true });
  }

  return true; // keep channel open for async response
});

// ─── Tab Updates ──────────────────────────────────────────────────────────

// Reset per-tab stats tracking when navigating to a new YouTube page
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (
    changeInfo.status === 'loading' &&
    tab.url &&
    tab.url.includes('youtube.com')
  ) {
    // Update badge for the active tab
    updateBadge();
  }
});
