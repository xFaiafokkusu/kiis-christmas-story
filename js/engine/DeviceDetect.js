/**
 * Detects mobile / coarse-pointer viewports and keeps an `is-mobile` class
 * synchronized on the document root for responsive layout & minigame tuning.
 */

let lastIsMobile = null;

export function isMobileDevice() {
  if (typeof window === 'undefined') return false;
  const coarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
  const narrow = window.innerWidth <= 760;
  const uaMobile =
    typeof navigator !== 'undefined' &&
    /Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini/i.test(navigator.userAgent || '');

  return narrow || (coarse && window.innerWidth <= 1024) || (uaMobile && window.innerWidth <= 1024);
}

export function syncMobileClass() {
  const mobile = isMobileDevice();
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('is-mobile', mobile);
    document.body?.classList.toggle('is-mobile', mobile);
  }
  return mobile;
}

export function initDeviceDetection(onChange) {
  const update = () => {
    const mobile = syncMobileClass();
    if (lastIsMobile !== mobile) {
      lastIsMobile = mobile;
      onChange?.(mobile);
    }
  };

  update();
  window.addEventListener('resize', update);
  window.addEventListener('orientationchange', update);

  return () => {
    window.removeEventListener('resize', update);
    window.removeEventListener('orientationchange', update);
  };
}
