/**
 * YouTube AdBlocker — Content Script
 *
 * Handles three layers of ad removal:
 *   1. DOM element removal (banners, overlays, promoted cards)
 *   2. Video ad skipping (auto-click skip button, mute+fast-forward fallback)
 *   3. MutationObserver to catch dynamically injected ads
 */

'use strict';

// ─── Selectors for ad-related DOM elements ───────────────────────────────────

const AD_ELEMENT_SELECTORS = [
  // Video player overlays / banners
  '.video-ads',
  '.ytp-ad-module',
  '.ytp-ad-overlay-container',
  '.ytp-ad-text-overlay',
  '.ytp-ad-image-overlay',
  '.ytp-ad-player-overlay',
  '.ytp-ad-player-overlay-instream-info',
  '.ytp-ad-skip-button-container',
  // Sidebar / homepage promoted content
  'ytd-display-ad-renderer',
  'ytd-promoted-sparkles-web-renderer',
  'ytd-promoted-video-renderer',
  'ytd-search-pyv-renderer',
  'ytd-banner-promo-renderer',
  'ytd-statement-banner-renderer',
  'ytd-in-feed-ad-layout-renderer',
  'ytd-ad-slot-renderer',
  '#masthead-ad',
  '#player-ads',
  // Premium upsell banners
  'ytd-mealbar-promo-renderer',
  'tp-yt-paper-dialog:has(ytd-mealbar-promo-renderer)',
  // Shorts ads
  'ytd-reel-video-renderer[is-ad]',
];

// ─── Remove static ad elements ───────────────────────────────────────────────

function removeAdElements() {
  for (const selector of AD_ELEMENT_SELECTORS) {
    try {
      document.querySelectorAll(selector).forEach((el) => {
        el.remove();
      });
    } catch (_) {
      // :has() not supported in all contexts — skip gracefully
    }
  }
}

// ─── Video ad skipping ───────────────────────────────────────────────────────

function handleVideoAd() {
  const video = document.querySelector('video.html5-main-video');
  if (!video) return;

  const adContainer = document.querySelector('.ad-showing');
  if (!adContainer) return;

  // 1. Try clicking the skip button immediately
  const skipBtn =
    document.querySelector('.ytp-ad-skip-button') ||
    document.querySelector('.ytp-skip-ad-button') ||
    document.querySelector('[class*="skip-button"]');

  if (skipBtn) {
    skipBtn.click();
    return;
  }

  // 2. Fast-forward the ad: set currentTime to near end so it ends quickly
  if (video.duration && isFinite(video.duration)) {
    video.currentTime = video.duration - 0.1;
  }

  // 3. Mute while the ad plays so it's silent
  video.muted = true;

  // 4. Speed up playback to minimum wait time
  try {
    video.playbackRate = 16;
  } catch (_) {}

  // Restore mute & speed once the ad is gone
  const restoreVideo = () => {
    if (!document.querySelector('.ad-showing')) {
      video.muted = false;
      video.playbackRate = 1;
      video.removeEventListener('timeupdate', restoreVideo);
    }
  };
  video.addEventListener('timeupdate', restoreVideo);
}

// ─── Hide the "Ad" badge / countdown overlay text ────────────────────────────

function hideAdOverlayUI() {
  const overlays = [
    '.ytp-ad-duration-remaining',
    '.ytp-ad-simple-ad-badge',
    '.ytp-ad-button-icon',
    '.ytp-ad-preview-container',
    '.ytp-ad-visit-advertiser-button',
  ];
  for (const sel of overlays) {
    document.querySelectorAll(sel).forEach((el) => {
      el.style.display = 'none';
    });
  }
}

// ─── Main tick ───────────────────────────────────────────────────────────────

function tick() {
  removeAdElements();
  handleVideoAd();
  hideAdOverlayUI();
}

// ─── MutationObserver — catch dynamically injected ads ───────────────────────

const observer = new MutationObserver(() => {
  tick();
});

observer.observe(document.documentElement, {
  childList: true,
  subtree: true,
});

// Run immediately and on navigation (YouTube is a SPA)
tick();

// YouTube navigates without full page reloads; re-run on yt-navigate-finish
document.addEventListener('yt-navigate-finish', () => {
  tick();
});

// Poll as a safety net for ads that appear after page settles
setInterval(tick, 1000);
