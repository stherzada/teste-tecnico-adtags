(() => {
  const GPT_URL = 'https://securepubads.g.doubleclick.net/tag/js/gpt.js';
  const AD_UNIT_PATH = '/8804/teste/qa1';
  const CONTAINER_ID = 'banner-gpt-qa1';
  const SLOT_ID = 'banner-gpt-qa1-slot';
  const DESKTOP_MIN_WIDTH = 768;
  const DESKTOP_SIZE = [728, 90];
  const MOBILE_SIZE = [300, 250];
  const REFRESH_INTERVAL_MS = 30000;
  const GLOBAL_NAME = 'bannerGptQa1';

  if (window[GLOBAL_NAME]) return;

  const DEBUG = new URLSearchParams(window.location.search).get('banner_debug') === '1';

  const STYLES = `
#${CONTAINER_ID} {
  position: fixed;
  z-index: 9999;
  right: 20px;
  bottom: 20px;
  line-height: 0;
}

#${CONTAINER_ID}[hidden] {
  display: none;
}

@media (min-width: ${DESKTOP_MIN_WIDTH}px) {
  #${CONTAINER_ID} {
    right: auto;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
  }
}
`;

  const googletag = (window.googletag = window.googletag || { cmd: [] });
  const desktopQuery = window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH}px)`);
  let slot = null;
  let container = null;
  let style = null;
  let refreshTimer = null;
  let destroyed = false;

  function log(...messages) {
    if (DEBUG) console.info('[banner-gpt]', ...messages);
  }

  function loadGpt() {
    if (document.querySelector(`script[src="${GPT_URL}"]`)) {
      log('gpt.js já estava na página');
      return;
    }
    const script = document.createElement('script');
    script.async = true;
    script.src = GPT_URL;
    script.addEventListener('load', () => log('gpt.js carregado'));
    script.addEventListener('error', () => log('falha ao carregar o gpt.js: banner não exibido'));
    document.head.appendChild(script);
  }

  function injectStyles() {
    style = document.createElement('style');
    style.id = `${CONTAINER_ID}-style`;
    style.textContent = STYLES;
    document.head.appendChild(style);
  }

  function createContainer() {
    container = document.createElement('aside');
    container.id = CONTAINER_ID;
    container.setAttribute('aria-label', 'Publicidade');
    const slotElement = document.createElement('div');
    slotElement.id = SLOT_ID;
    container.appendChild(slotElement);
    document.body.appendChild(container);
  }

  function refresh(reason) {
    googletag.cmd.push(() => {
      if (destroyed) return;
      log(`refresh (${reason})`);
      googletag.pubads().refresh([slot]);
    });
  }

  function scheduleRefresh() {
    window.clearInterval(refreshTimer);
    refreshTimer = window.setInterval(() => refresh('30s'), REFRESH_INTERVAL_MS);
  }

  function handleBreakpointChange(event) {
    refresh(event.matches ? 'mudou para desktop' : 'mudou para mobile');
    scheduleRefresh();
  }

  function handleRenderEnded(event) {
    if (event.slot !== slot) return;
    container.hidden = event.isEmpty;
    const size = Array.isArray(event.size) ? event.size.join('x') : event.size;
    log(event.isEmpty ? 'sem anúncio: banner oculto' : `anúncio exibido: ${size}`);
  }

  function displayBanner() {
    googletag.cmd.push(() => {
      if (destroyed) return;

      const mapping = googletag
        .sizeMapping()
        .addSize([DESKTOP_MIN_WIDTH, 0], DESKTOP_SIZE)
        .addSize([0, 0], MOBILE_SIZE)
        .build();

      slot = googletag.defineSlot(AD_UNIT_PATH, [DESKTOP_SIZE, MOBILE_SIZE], SLOT_ID);
      if (!slot) {
        log(`a GPT recusou o slot ${AD_UNIT_PATH}`);
        return;
      }

      slot.defineSizeMapping(mapping).addService(googletag.pubads());
      googletag.pubads().addEventListener('slotRenderEnded', handleRenderEnded);
      googletag.enableServices();
      googletag.display(SLOT_ID);
      log(`slot ${AD_UNIT_PATH} exibido`);
      scheduleRefresh();
      desktopQuery.addEventListener('change', handleBreakpointChange);
    });
  }

  function start() {
    injectStyles();
    createContainer();
    displayBanner();
  }

  function destroy() {
    destroyed = true;
    window.clearInterval(refreshTimer);
    desktopQuery.removeEventListener('change', handleBreakpointChange);
    document.removeEventListener('DOMContentLoaded', start);

    const destroyedSlot = slot;
    if (destroyedSlot) {
      googletag.cmd.push(() => {
        googletag.pubads().removeEventListener('slotRenderEnded', handleRenderEnded);
        googletag.destroySlots([destroyedSlot]);
      });
    }

    container?.remove();
    style?.remove();
    delete window[GLOBAL_NAME];
    log('banner removido');
  }

  window[GLOBAL_NAME] = { destroy };

  loadGpt();

  if (document.body) {
    start();
  } else {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  }
})();
