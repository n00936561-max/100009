/**
 * YouTube AdBlocker — Background Service Worker (Manifest V3)
 *
 * Responsibilities:
 *   - Track enabled/disabled state in chrome.storage.local
 *   - Dynamically enable/disable the declarativeNetRequest ruleset
 *   - Update the extension badge to reflect current state
 */

'use strict';

const RULESET_ID = 'ruleset_1';

// ─── Initialise on install ───────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(async () => {
  const { enabled } = await chrome.storage.local.get({ enabled: true });
  await applyState(enabled);
  updateBadge(enabled);
});

// ─── Listen for toggle messages from popup ───────────────────────────────────

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_STATE') {
    chrome.storage.local.get({ enabled: true }, ({ enabled }) => {
      sendResponse({ enabled });
    });
    return true; // keep channel open for async response
  }

  if (message.type === 'SET_STATE') {
    const { enabled } = message;
    chrome.storage.local.set({ enabled }, async () => {
      await applyState(enabled);
      updateBadge(enabled);
      sendResponse({ ok: true });
    });
    return true;
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function applyState(enabled) {
  try {
    if (enabled) {
      await chrome.declarativeNetRequest.enableRulesets([RULESET_ID]);
    } else {
      await chrome.declarativeNetRequest.disableRulesets([RULESET_ID]);
    }
  } catch (err) {
    console.error('[YT AdBlocker] Failed to toggle ruleset:', err);
  }
}

function updateBadge(enabled) {
  chrome.action.setBadgeText({ text: enabled ? 'ON' : 'OFF' });
  chrome.action.setBadgeBackgroundColor({
    color: enabled ? '#cc0000' : '#888888',
  });
}
