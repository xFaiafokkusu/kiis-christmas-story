/**
 * ============================================================================
 * embed.js — Lightweight Host-Website Iframe Embed Helper
 * ============================================================================
 *
 * WHAT THIS FILE DOES:
 *   Lets another website (like the Advent Calendar site) embed this game with
 *   two lines of HTML. It finds a target `<div id="kiis-christmas-game">`,
 *   mounts a responsive 16:9 `<iframe>` pointing to `index.html`, and forwards
 *   `postMessage` milestone events (`ready`, `ending`, `complete`) to the host page!
 *
 * Usage on the host page:
 *   <div id="kiis-christmas-game"></div>
 *   <script src="https://<username>.github.io/kiis-christmas-story/embed.js"></script>
 *
 * Optional <script> attributes:
 *   data-target="#custom-container-id"   Mount target selector (default: #kiis-christmas-game)
 *   data-src="https://.../index.html"    Explicit game URL (inferred automatically from script src)
 *
 * KEY CODING CONCEPTS DEMONSTRATED HERE:
 *   1. IIFE `(function () { ... })()` — wrapping code in an immediately invoked
 *      function so local variables don't leak onto the host page's `window`.
 *   2. URL Resolution (`new URL('index.html', currentScript.src)`) — computing
 *      the game's URL relative to wherever `embed.js` was hosted.
 *   3. Cross-Frame Security (`event.origin !== expectedOrigin`) — always verify
 *      the sender's origin before trusting `postMessage` data!
 *   4. `CustomEvent` — translating iframe messages into standard DOM events.
 * ============================================================================
 */
(function () {
  const currentScript =
    document.currentScript ||
    document.querySelector('script[src*="embed.js"]');
  const targetSelector =
    currentScript?.getAttribute('data-target') || '#kiis-christmas-game';

  function resolveGameUrl() {
    const explicitSrc = currentScript?.getAttribute('data-src');
    if (explicitSrc) return explicitSrc;

    if (currentScript?.src) {
      return new URL('index.html', currentScript.src).toString();
    }
    return './index.html';
  }

  function mount() {
    let container = document.querySelector(targetSelector);
    if (!container && currentScript && currentScript.parentNode) {
      container = document.createElement('div');
      container.id = 'kiis-christmas-game';
      currentScript.parentNode.insertBefore(container, currentScript.nextSibling);
    }
    if (!container) return;

    const gameUrl = resolveGameUrl();
    let expectedOrigin = null;
    try {
      expectedOrigin = new URL(gameUrl, window.location.href).origin;
    } catch {
      expectedOrigin = null;
    }

    container.style.position = 'relative';
    container.style.width = '100%';
    container.style.aspectRatio = '16 / 9';
    container.style.overflow = 'hidden';
    container.style.background = '#070d1e';

    const iframe = document.createElement('iframe');
    iframe.src = gameUrl;
    iframe.title = "Kii's Christmas Story";
    iframe.loading = 'lazy';
    iframe.setAttribute('allow', 'autoplay; fullscreen');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = '0';
    iframe.style.display = 'block';

    container.innerHTML = '';
    container.appendChild(iframe);

    // Map incoming `postMessage` event names to host-page CustomEvent names.
    const eventMap = {
      'kiis-game:ready': 'kiis-game-ready',
      'kiis-game:ending': 'kiis-game-ending',
      'kiis-game:backrooms-credits': 'kiis-game-backrooms-credits',
      'kiis-game:complete': 'kiis-game-complete',
    };

    window.addEventListener('message', (event) => {
      // Security check: ignore messages from unrelated origins/tabs.
      if (
        expectedOrigin &&
        expectedOrigin !== 'null' &&
        event.origin !== expectedOrigin
      ) {
        return;
      }
      const data = event.data;
      if (!data || data.source !== 'kiis-christmas-story') return;

      const customName = eventMap[data.event];
      if (customName) {
        const customEvent = new CustomEvent(customName, { detail: data });
        container.dispatchEvent(customEvent);
        window.dispatchEvent(customEvent);
      }
    });
  }

  // Wait until the DOM exists before looking up `targetSelector`.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
