// YouTube Ad Blocker - Content Script
// Handles: skipping ads, muting/speeding unskippable ads, hiding ad UI

(function () {
  'use strict';

  const CONFIG = {
    checkInterval: 300,       // ms between ad checks
    skipDelay: 100,           // ms before clicking skip button
    maxAdSpeed: 16,           // playback rate for unskippable ads
  };

  let adObserver = null;
  let checkTimer = null;
  let stats = { blocked: 0, skipped: 0 };

  // ─── Selectors ────────────────────────────────────────────────────────────

  const SKIP_BUTTON_SELECTORS = [
    '.ytp-skip-ad-button',
    '.ytp-ad-skip-button',
    '.ytp-ad-skip-button-modern',
    '[class*="skip-ad"]',
    '[class*="skipAd"]',
  ];

  const AD_OVERLAY_SELECTORS = [
    '.ytp-ad-overlay-container',
    '.ytp-ad-text-overlay',
    '.ytp-ad-image-overlay',
    '.ytp-ad-overlay-slot',
  ];

  // ─── Utilities ────────────────────────────────────────────────────────────

  function $(selector, root = document) {
    return root.querySelector(selector);
  }

  function isAdPlaying() {
    // Check for ad badge in player
    const adBadge = $('.ytp-ad-simple-ad-badge, .ytp-ad-preview-container, .ytp-ad-duration-remaining');
    if (adBadge) return true;

    // Check player classes
    const player = $('#movie_player, .html5-video-player');
    if (player && (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))) {
      return true;
    }

    return false;
  }

  // ─── Skip Button Handler ──────────────────────────────────────────────────

  function trySkipAd() {
    for (const selector of SKIP_BUTTON_SELECTORS) {
      const btn = $(selector);
      if (btn) {
        setTimeout(() => {
          btn.click();
          stats.skipped++;
          updateBadge();
          console.debug('[YT AdBlocker] Skipped ad');
        }, CONFIG.skipDelay);
        return true;
      }
    }
    return false;
  }

  // ─── Speed Through Unskippable Ads ────────────────────────────────────────

  function handleUnskippableAd(video) {
    if (!video) return;

    const hasSkipButton = SKIP_BUTTON_SELECTORS.some(s => $(s));
    if (hasSkipButton) return; // will be skipped normally

    // Mute and speed through the ad
    if (!video.dataset.adMuted) {
      video.dataset.adMuted = '1';
      video.muted = true;
      video.volume = 0;
    }

    if (video.playbackRate !== CONFIG.maxAdSpeed) {
      video.playbackRate = CONFIG.maxAdSpeed;
    }
  }

  function restoreVideo(video) {
    if (!video || !video.dataset.adMuted) return;
    delete video.dataset.adMuted;
    video.muted = false;
    video.volume = parseFloat(localStorage.getItem('yt-player-volume') || '1');
    video.playbackRate = 1;
  }

  // ─── Overlay Ad Removal ───────────────────────────────────────────────────

  function removeOverlayAds() {
    for (const selector of AD_OVERLAY_SELECTORS) {
      document.querySelectorAll(selector).forEach(el => {
        el.remove();
        stats.blocked++;
        updateBadge();
      });
    }
  }

  // ─── Info Card / End Card Ad Elements ────────────────────────────────────

  function removeAdCards() {
    document.querySelectorAll(
      '.ytd-ad-slot-renderer, ytd-action-companion-ad-renderer, ' +
      'ytd-display-ad-renderer, ytd-promoted-sparkles-web-renderer, ' +
      'ytd-rich-item-renderer:has([aria-label*="Ad"]), ' +
      'ytd-statement-banner-renderer, ytd-in-feed-ad-layout-renderer, ' +
      '.ytd-banner-promo-renderer, ytd-ad-slot-renderer, ' +
      '#masthead-ad, #player-ads, #search-ads'
    ).forEach(el => {
      el.style.display = 'none';
    });
  }

  // ─── Main Ad Check Loop ───────────────────────────────────────────────────

  function checkForAds() {
    const video = $('video.html5-main-video, video');

    if (isAdPlaying()) {
      // 1. Try to skip
      const skipped = trySkipAd();

      // 2. If can't skip, speed through
      if (!skipped && video) {
        handleUnskippableAd(video);
      }
    } else {
      // Restore video if we modified it
      if (video && video.dataset.adMuted) {
        restoreVideo(video);
      }
    }

    // Always try to remove overlay/banner ads
    removeOverlayAds();
    removeAdCards();
  }

  // ─── DOM Mutation Observer ────────────────────────────────────────────────

  function startObserver() {
    if (adObserver) adObserver.disconnect();

    adObserver = new MutationObserver((mutations) => {
      // Debounce: only run if relevant nodes changed
      const relevant = mutations.some(m =>
        [...m.addedNodes].some(n =>
          n.nodeType === 1 && (
            n.id === 'movie_player' ||
            (n.className && typeof n.className === 'string' &&
              (n.className.includes('ad') || n.className.includes('ytp')))
          )
        )
      );
      if (relevant) checkForAds();
    });

    adObserver.observe(document.body, { childList: true, subtree: true });
  }

  // ─── Interval Check ───────────────────────────────────────────────────────

  function startInterval() {
    if (checkTimer) clearInterval(checkTimer);
    checkTimer = setInterval(checkForAds, CONFIG.checkInterval);
  }

  // ─── Badge / Storage ──────────────────────────────────────────────────────

  function updateBadge() {
    try {
      chrome.runtime.sendMessage({
        type: 'UPDATE_STATS',
        stats: stats,
      });
    } catch (_) {
      // Extension context may be invalidated on navigation; ignore
    }
  }

  // ─── YouTube SPA Navigation ───────────────────────────────────────────────

  // YouTube is a SPA; re-run setup on navigation
  let lastUrl = location.href;
  new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      checkForAds();
    }
  }).observe(document, { subtree: true, childList: true });

  // ─── Init ─────────────────────────────────────────────────────────────────

  function init() {
    // Load persisted stats
    chrome.storage.local.get(['stats'], (result) => {
      if (result.stats) stats = result.stats;
    });

    startObserver();
    startInterval();

    // Run once immediately after DOM is ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', checkForAds);
    } else {
      checkForAds();
    }
  }

  init();
})();
