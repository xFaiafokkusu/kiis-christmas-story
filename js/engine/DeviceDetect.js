/**
 * ============================================================================
 * DeviceDetect.js — Mobile & Touch-Screen Detection
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Figures out whether the player is using a phone/tablet (or a narrow browser
 *   window) and toggles the CSS class `is-mobile` on `<html>` and `<body>`.
 *   Our CSS stylesheet and minigames check that flag to adapt button sizes,
 *   timers, and touch controls.
 *
 * HOW IT CONNECTS:
 *   Imported by `js/main.js`, which calls `initDeviceDetection(...)` at startup
 *   so the layout reacts automatically if the user resizes their window or
 *   rotates their phone.
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. Feature Detection vs. User-Agent Sniffing (`matchMedia` vs. `navigator.userAgent`).
 *   2. Optional Chaining (`?.`) so missing browser APIs never crash the script.
 *   3. `requestAnimationFrame` Throttling so rapid `resize` events don't spam work.
 *   4. Closure Teardown Pattern — returning a cleanup function to unsubscribe listeners.
 * ============================================================================
 */

// Pre-check the User-Agent string ONCE when this module loads.
// The device's browser identity doesn't change while the tab is open, so running
// this regular expression once saves repeated regex work on every resize event.
const IS_MOBILE_UA =
  typeof navigator !== 'undefined' &&
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');

/**
 * Checks whether the current viewport should use the mobile layout & controls.
 * Returns `true` for narrow screens (<=760px) or touch/mobile devices up to 1024px.
 *
 * @returns {boolean}
 */
export function isMobileDevice() {
  // Guard against non-browser environments (e.g., server-side tools or unit tests).
  if (typeof window === 'undefined') return false;

  // Feature detection: `(pointer: coarse)` asks the browser if the primary
  // pointing device is imprecise (like a finger) rather than a fine mouse cursor.
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
  const narrow = window.innerWidth <= 760;

  return narrow || (coarse && window.innerWidth <= 1024) || (IS_MOBILE_UA && window.innerWidth <= 1024);
}

/**
 * Synchronizes the `is-mobile` CSS class on `<html>` and `<body>`.
 *
 * @returns {boolean} The current mobile state.
 */
export function syncMobileClass() {
  const mobile = isMobileDevice();
  if (typeof document !== 'undefined') {
    // `classList.toggle(name, force)` adds the class when `force` is true,
    // and removes it when `force` is false.
    document.documentElement.classList.toggle('is-mobile', mobile);
    document.body?.classList.toggle('is-mobile', mobile);
  }
  return mobile;
}

/**
 * Starts listening for viewport changes and notifies `onChange(isMobile)`
 * whenever the mobile/desktop state flips.
 *
 * Returns a cleanup ("unsubscribe") function that cancels pending work and
 * detaches all event listeners so nothing leaks if the caller tears down.
 *
 * @param {(isMobile: boolean) => void} [onChange]
 * @returns {() => void} Cleanup function to stop listening.
 */
export function initDeviceDetection(onChange) {
  // Keep `lastIsMobile` scoped *inside* this function (a closure!) so multiple
  // or restarted subscriptions always get their own clean initial notification.
  let lastIsMobile = null;
  let pendingRaf = null;

  const update = () => {
    const mobile = isMobileDevice();
    // Skip DOM writes and callbacks if the boolean state hasn't actually changed.
    if (lastIsMobile === mobile) return;
    lastIsMobile = mobile;
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('is-mobile', mobile);
      document.body?.classList.toggle('is-mobile', mobile);
    }
    onChange?.(mobile);
  };

  // Dragging a browser window edge fires `resize` dozens of times per second.
  // Batching into one `requestAnimationFrame` callback coalesces those bursts
  // to at most once per screen repaint (~60Hz).
  const scheduleUpdate = () => {
    if (pendingRaf !== null) return;
    pendingRaf = window.requestAnimationFrame(() => {
      pendingRaf = null;
      update();
    });
  };

  update();
  window.addEventListener('resize', scheduleUpdate);

  // Listen to MediaQueryList changes for pointer/width breakpoints when supported.
  const coarseMq = window.matchMedia?.('(pointer: coarse)');
  coarseMq?.addEventListener?.('change', scheduleUpdate);

  // Return a teardown closure that cleans up everything we registered above.
  return () => {
    if (pendingRaf !== null) {
      window.cancelAnimationFrame(pendingRaf);
      pendingRaf = null;
    }
    window.removeEventListener('resize', scheduleUpdate);
    coarseMq?.removeEventListener?.('change', scheduleUpdate);
  };
}
