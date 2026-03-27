'use strict';

const toggle = document.getElementById('toggle');
const badge  = document.getElementById('status-badge');

function setUI(enabled) {
  toggle.checked = enabled;
  badge.textContent = enabled ? 'Active' : 'Disabled';
  badge.className = enabled ? 'on' : 'off';
}

// Load current state from background
chrome.runtime.sendMessage({ type: 'GET_STATE' }, ({ enabled }) => {
  setUI(enabled);
});

// Send new state when user flips the switch
toggle.addEventListener('change', () => {
  const enabled = toggle.checked;
  setUI(enabled);
  chrome.runtime.sendMessage({ type: 'SET_STATE', enabled });
});
