(() => {
  const GPT_URL = 'https://securepubads.g.doubleclick.net/tag/js/gpt.js';
  const AD_UNIT_PATH = '/8804/teste/qa1';
  const CONTAINER_ID = 'banner-gpt-qa1';
  const SLOT_ID = 'banner-gpt-qa1-slot';
  const DESKTOP_MIN_WIDTH = 768;
  const DESKTOP_SIZE = [728, 90];
  const MOBILE_SIZE = [300, 250];
  const REFRESH_INTERVAL_MS = 30000;
  const LOADED_FLAG = Symbol.for('banner-gpt-qa1');

  if (window[LOADED_FLAG]) return;
  window[LOADED_FLAG] = true;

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
  let refreshTimer = null;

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
    const style = document.createElement('style');
    style.id = `${CONTAINER_ID}-style`;
    style.textContent = STYLES;
    document.head.appendChild(style);
  }

  function createContainer() {
    const container = document.createElement('aside');
    container.id = CONTAINER_ID;
    container.setAttribute('aria-label', 'Publicidade');
    const slot = document.createElement('div');
    slot.id = SLOT_ID;
    container.appendChild(slot);
    document.body.appendChild(container);
    return container;
  }

  function refresh(slot, reason) {
    googletag.cmd.push(() => {
      log(`refresh (${reason})`);
      googletag.pubads().refresh([slot]);
    });
  }

  function scheduleRefresh(slot) {
    window.clearInterval(refreshTimer);
    refreshTimer = window.setInterval(() => refresh(slot, '30s'), REFRESH_INTERVAL_MS);
  }

  function refreshOnBreakpointChange(slot) {
    const desktop = window.matchMedia(`(min-width: ${DESKTOP_MIN_WIDTH}px)`);
    desktop.addEventListener('change', (event) => {
      refresh(slot, event.matches ? 'mudou para desktop' : 'mudou para mobile');
      scheduleRefresh(slot);
    });
  }

  function hideWhenEmpty(slot, container) {
    googletag.pubads().addEventListener('slotRenderEnded', (event) => {
      if (event.slot !== slot) return;
      container.hidden = event.isEmpty;
      const size = Array.isArray(event.size) ? event.size.join('x') : event.size;
      log(event.isEmpty ? 'sem anúncio: banner oculto' : `anúncio exibido: ${size}`);
    });
  }

  function displayBanner(container) {
    googletag.cmd.push(() => {
      const mapping = googletag
        .sizeMapping()
        .addSize([DESKTOP_MIN_WIDTH, 0], DESKTOP_SIZE)
        .addSize([0, 0], MOBILE_SIZE)
        .build();

      const slot = googletag.defineSlot(AD_UNIT_PATH, [DESKTOP_SIZE, MOBILE_SIZE], SLOT_ID);
      if (!slot) {
        log(`a GPT recusou o slot ${AD_UNIT_PATH}`);
        return;
      }

      slot.defineSizeMapping(mapping).addService(googletag.pubads());
      hideWhenEmpty(slot, container);
      googletag.enableServices();
      googletag.display(SLOT_ID);
      log(`slot ${AD_UNIT_PATH} exibido`);
      scheduleRefresh(slot);
      refreshOnBreakpointChange(slot);
    });
  }

  function start() {
    injectStyles();
    displayBanner(createContainer());
  }

  loadGpt();

  if (document.body) {
    start();
  } else {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  }
})();
