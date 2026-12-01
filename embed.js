/**
 * Lightweight embed helper for the host Advent Calendar website.
 *
 * Usage on the host page:
 *   <div id="kiis-christmas-game"></div>
 *   <script src="https://<username>.github.io/kiis-christmas-story/embed.js"></script>
 *
 * Optional <script> attributes:
 *   data-target="#custom-container-id"   Mount target selector (default: #kiis-christmas-game)
 *   data-src="https://.../index.html"    Explicit game URL (inferred automatically from script src)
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

    window.addEventListener('message', (event) => {
      if (
        expectedOrigin &&
        expectedOrigin !== 'null' &&
        event.origin !== expectedOrigin
      ) {
        return;
      }
      const data = event.data;
      if (!data || data.source !== 'kiis-christmas-story') return;

      if (data.event === 'kiis-game:ready') {
        const readyEvent = new CustomEvent('kiis-game-ready', { detail: data });
        container.dispatchEvent(readyEvent);
        window.dispatchEvent(readyEvent);
      } else if (data.event === 'kiis-game:ending') {
        const endingEvent = new CustomEvent('kiis-game-ending', { detail: data });
        container.dispatchEvent(endingEvent);
        window.dispatchEvent(endingEvent);
      } else if (data.event === 'kiis-game:backrooms-credits') {
        const creditsEvent = new CustomEvent('kiis-game-backrooms-credits', {
          detail: data,
        });
        container.dispatchEvent(creditsEvent);
        window.dispatchEvent(creditsEvent);
      } else if (data.event === 'kiis-game:complete') {
        const completeEvent = new CustomEvent('kiis-game-complete', {
          detail: data,
        });
        container.dispatchEvent(completeEvent);
        window.dispatchEvent(completeEvent);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
