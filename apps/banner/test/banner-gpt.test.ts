import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const GPT_URL = 'https://securepubads.g.doubleclick.net/tag/js/gpt.js';
const SLOT_ID = 'banner-gpt-qa1-slot';
const REFRESH_INTERVAL_MS = 30000;
const BANNER_FILE = process.env.BANNER_FILE ?? 'src/banner-gpt.js';
const BANNER_SOURCE = readFileSync(resolve(import.meta.dirname, '..', BANNER_FILE), 'utf8');

type Command = () => void;

function createFakeGoogletag() {
  const mapping = [{ mapping: 'built' }];
  const builder = {
    addSize: vi.fn(() => builder),
    build: vi.fn(() => mapping),
  };
  const slot = {
    defineSizeMapping: vi.fn(() => slot),
    addService: vi.fn(() => slot),
  };
  const listeners: Record<string, (event: unknown) => void> = {};
  const pubads = {
    refresh: vi.fn(),
    addEventListener: vi.fn((name: string, listener: (event: unknown) => void) => {
      listeners[name] = listener;
    }),
    removeEventListener: vi.fn(),
  };
  const googletag = {
    cmd: [] as Command[] | { push: (...commands: Command[]) => void },
    sizeMapping: vi.fn(() => builder),
    defineSlot: vi.fn(() => slot),
    pubads: vi.fn(() => pubads),
    enableServices: vi.fn(),
    display: vi.fn(),
    destroySlots: vi.fn(),
  };

  function finishLoading() {
    const queued = googletag.cmd as Command[];
    googletag.cmd = { push: (...commands) => commands.forEach((command) => command()) };
    queued.forEach((command) => command());
  }

  function renderEnded(event: { isEmpty: boolean; size?: number[]; slot?: unknown }) {
    listeners.slotRenderEnded?.({ slot, ...event });
  }

  return { googletag, builder, mapping, slot, pubads, finishLoading, renderEnded };
}

let breakpointListener: ((event: { matches: boolean }) => void) | undefined;
const matchMedia = vi.fn(() => ({
  addEventListener: (_: string, listener: (event: { matches: boolean }) => void) => {
    breakpointListener = listener;
  },
  removeEventListener: (_: string, listener: (event: { matches: boolean }) => void) => {
    if (breakpointListener === listener) breakpointListener = undefined;
  },
}));

function crossBreakpoint(matches: boolean) {
  breakpointListener?.({ matches });
}

type FakeGoogletag = ReturnType<typeof createFakeGoogletag>;

declare global {
  interface Window {
    googletag?: unknown;
    bannerGptQa1?: { destroy: () => void };
  }
}

function runBanner(fake?: FakeGoogletag) {
  if (fake) window.googletag = fake.googletag;
  new Function(BANNER_SOURCE)();
}

beforeEach(() => {
  vi.useFakeTimers();
  if (!document.body) document.documentElement.appendChild(document.createElement('body'));
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  delete window.googletag;
  delete window.bannerGptQa1;
  window.history.replaceState(null, '', '/');
  breakpointListener = undefined;
  matchMedia.mockClear();
  window.matchMedia = matchMedia as unknown as typeof window.matchMedia;
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('carregamento da GPT', () => {
  it('injeta o gpt.js assíncrono uma única vez no head', () => {
    runBanner();

    const scripts = document.head.querySelectorAll(`script[src="${GPT_URL}"]`);
    expect(scripts).toHaveLength(1);
    expect((scripts[0] as HTMLScriptElement).async).toBe(true);
  });

  it('não injeta de novo quando a página já carrega o gpt.js', () => {
    const existing = document.createElement('script');
    existing.src = GPT_URL;
    document.head.appendChild(existing);

    runBanner();

    expect(document.querySelectorAll(`script[src="${GPT_URL}"]`)).toHaveLength(1);
  });

  it('cria a fila googletag.cmd quando ela ainda não existe', () => {
    runBanner();

    expect(window.googletag).toEqual({ cmd: [expect.any(Function)] });
  });

  it('preserva a fila e os comandos que a página já tinha', () => {
    const fake = createFakeGoogletag();
    const pageCommand = vi.fn();
    (fake.googletag.cmd as Command[]).push(pageCommand);

    runBanner(fake);
    fake.finishLoading();

    expect(window.googletag).toBe(fake.googletag);
    expect(pageCommand).toHaveBeenCalledOnce();
    expect(fake.googletag.display).toHaveBeenCalledOnce();
  });
});

describe('contêiner e estilos', () => {
  it('cria o contêiner como região "Publicidade" com o div do slot', () => {
    runBanner();

    const container = document.getElementById('banner-gpt-qa1');
    expect(container?.tagName).toBe('ASIDE');
    expect(container).toHaveProperty('ariaLabel', 'Publicidade');
    expect(container?.parentElement).toBe(document.body);
    expect(container?.querySelector(`#${SLOT_ID}`)).not.toBeNull();
  });

  it('aplica position fixed: canto inferior direito no mobile e bottom 0 a partir de 768px', () => {
    runBanner();

    const css = document.getElementById('banner-gpt-qa1-style')?.textContent ?? '';
    const [mobile, desktop] = css.split('@media (min-width: 768px)');
    expect(mobile).toMatch(/position: fixed;/);
    expect(mobile).toMatch(/right: 20px;/);
    expect(mobile).toMatch(/bottom: 20px;/);
    expect(desktop).toMatch(/bottom: 0;/);
    expect(desktop).toMatch(/left: 50%;/);
    expect(desktop).toMatch(/transform: translateX\(-50%\);/);
  });
});

describe('script colado no head', () => {
  it('espera o body existir para criar o banner', () => {
    const fake = createFakeGoogletag();
    const body = document.body;
    body.remove();

    expect(() => runBanner(fake)).not.toThrow();
    expect(document.head.querySelector(`script[src="${GPT_URL}"]`)).not.toBeNull();
    fake.finishLoading();
    expect(fake.googletag.display).not.toHaveBeenCalled();

    document.documentElement.appendChild(body);
    document.dispatchEvent(new Event('DOMContentLoaded'));

    expect(body.querySelector('#banner-gpt-qa1')).not.toBeNull();
    expect(fake.googletag.display).toHaveBeenCalledWith(SLOT_ID);
  });
});

describe('slot', () => {
  it('não chama a GPT antes de ela carregar', () => {
    const fake = createFakeGoogletag();

    runBanner(fake);

    expect(fake.googletag.defineSlot).not.toHaveBeenCalled();
    expect(fake.googletag.cmd).toHaveLength(1);
  });

  it('mapeia 728x90 a partir de 768px e 300x250 abaixo disso', () => {
    const fake = createFakeGoogletag();

    runBanner(fake);
    fake.finishLoading();

    expect(fake.builder.addSize.mock.calls).toEqual([
      [
        [768, 0],
        [728, 90],
      ],
      [
        [0, 0],
        [300, 250],
      ],
    ]);
    expect(fake.slot.defineSizeMapping).toHaveBeenCalledWith(fake.mapping);
  });

  it('define o adunit /8804/teste/qa1 no div do contêiner e exibe', () => {
    const fake = createFakeGoogletag();

    runBanner(fake);
    fake.finishLoading();

    expect(fake.googletag.defineSlot).toHaveBeenCalledWith(
      '/8804/teste/qa1',
      [
        [728, 90],
        [300, 250],
      ],
      SLOT_ID,
    );
    expect(fake.slot.addService).toHaveBeenCalledWith(fake.pubads);
    expect(fake.googletag.enableServices).toHaveBeenCalledOnce();
    expect(fake.googletag.display).toHaveBeenCalledWith(SLOT_ID);
  });

  it('não exibe nem agenda refresh se a GPT recusar o slot', () => {
    const fake = createFakeGoogletag();
    fake.googletag.defineSlot.mockReturnValueOnce(null as never);

    runBanner(fake);
    fake.finishLoading();
    vi.advanceTimersByTime(REFRESH_INTERVAL_MS * 2);

    expect(fake.googletag.display).not.toHaveBeenCalled();
    expect(fake.pubads.refresh).not.toHaveBeenCalled();
  });
});

describe('refresh de 30 segundos', () => {
  it('chama pubads().refresh só com o slot do banner a cada 30s', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();

    vi.advanceTimersByTime(REFRESH_INTERVAL_MS - 1);
    expect(fake.pubads.refresh).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(fake.pubads.refresh).toHaveBeenCalledOnce();
    expect(fake.pubads.refresh).toHaveBeenLastCalledWith([fake.slot]);

    vi.advanceTimersByTime(REFRESH_INTERVAL_MS * 2);
    expect(fake.pubads.refresh).toHaveBeenCalledTimes(3);
  });

  it('atualiza o mesmo slot, sem recriar a tag nem exibir de novo', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();

    vi.advanceTimersByTime(REFRESH_INTERVAL_MS * 3);

    expect(fake.googletag.defineSlot).toHaveBeenCalledOnce();
    expect(fake.googletag.display).toHaveBeenCalledOnce();
    expect(document.querySelectorAll('#banner-gpt-qa1')).toHaveLength(1);
  });

  it('só agenda o refresh depois que a GPT carrega', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);

    vi.advanceTimersByTime(REFRESH_INTERVAL_MS * 2);
    expect(vi.getTimerCount()).toBe(0);

    fake.finishLoading();
    expect(vi.getTimerCount()).toBe(1);
  });
});

describe('sem anúncio (no-fill)', () => {
  it('oculta o banner quando a GPT não entrega anúncio e mostra de novo no próximo', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();
    const container = document.getElementById('banner-gpt-qa1') as HTMLElement;

    fake.renderEnded({ isEmpty: true });
    expect(container.hidden).toBe(true);

    fake.renderEnded({ isEmpty: false, size: [728, 90] });
    expect(container.hidden).toBe(false);
  });

  it('ignora o resultado de outros slots da página', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();

    fake.renderEnded({ isEmpty: true, slot: { outro: 'slot' } });

    expect((document.getElementById('banner-gpt-qa1') as HTMLElement).hidden).toBe(false);
  });
});

describe('troca de breakpoint', () => {
  it('observa a mesma largura do SizeMapping', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();

    expect(matchMedia).toHaveBeenCalledWith('(min-width: 768px)');
  });

  it('faz refresh na hora ao cruzar 768px e recomeça a contagem de 30s', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();

    vi.advanceTimersByTime(20000);
    crossBreakpoint(false);
    expect(fake.pubads.refresh).toHaveBeenCalledOnce();
    expect(fake.pubads.refresh).toHaveBeenLastCalledWith([fake.slot]);

    vi.advanceTimersByTime(REFRESH_INTERVAL_MS - 1);
    expect(fake.pubads.refresh).toHaveBeenCalledOnce();

    vi.advanceTimersByTime(1);
    expect(fake.pubads.refresh).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(1);
  });
});

describe('script colado duas vezes', () => {
  it('cria um único banner, com um único slot e um único timer', () => {
    const fake = createFakeGoogletag();

    runBanner(fake);
    runBanner(fake);
    fake.finishLoading();

    expect(document.querySelectorAll(`script[src="${GPT_URL}"]`)).toHaveLength(1);
    expect(document.querySelectorAll('#banner-gpt-qa1')).toHaveLength(1);
    expect(document.querySelectorAll('#banner-gpt-qa1-style')).toHaveLength(1);
    expect(fake.googletag.defineSlot).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(1);
  });
});

describe('modo debug', () => {
  it('não escreve no console sem ?banner_debug=1', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const fake = createFakeGoogletag();

    runBanner(fake);
    fake.finishLoading();
    vi.advanceTimersByTime(REFRESH_INTERVAL_MS);

    expect(info).not.toHaveBeenCalled();
  });

  it('registra exibição, resultado e refresh com ?banner_debug=1', () => {
    window.history.replaceState(null, '', '/?banner_debug=1');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const fake = createFakeGoogletag();

    runBanner(fake);
    fake.finishLoading();
    fake.renderEnded({ isEmpty: false, size: [728, 90] });
    vi.advanceTimersByTime(REFRESH_INTERVAL_MS);

    const messages = info.mock.calls.map((call) => call.join(' '));
    expect(messages).toEqual([
      '[banner-gpt] slot /8804/teste/qa1 exibido',
      '[banner-gpt] anúncio exibido: 728x90',
      '[banner-gpt] refresh (30s)',
    ]);
  });

  it('registra a falha ao carregar o gpt.js, sem agendar refresh', () => {
    window.history.replaceState(null, '', '/?banner_debug=1');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});

    runBanner();
    document.head.querySelector(`script[src="${GPT_URL}"]`)?.dispatchEvent(new Event('error'));

    expect(info).toHaveBeenCalledWith(
      '[banner-gpt]',
      'falha ao carregar o gpt.js: banner não exibido',
    );
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('remoção (SPA)', () => {
  it('expõe window.bannerGptQa1.destroy, que remove tudo o que o script criou', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();

    window.bannerGptQa1?.destroy();

    expect(document.getElementById('banner-gpt-qa1')).toBeNull();
    expect(document.getElementById('banner-gpt-qa1-style')).toBeNull();
    expect(fake.googletag.destroySlots).toHaveBeenCalledWith([fake.slot]);
    expect(fake.pubads.removeEventListener).toHaveBeenCalledWith(
      'slotRenderEnded',
      expect.any(Function),
    );
    expect(window.bannerGptQa1).toBeUndefined();
  });

  it('para o refresh e deixa de reagir ao breakpoint', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();

    window.bannerGptQa1?.destroy();
    vi.advanceTimersByTime(REFRESH_INTERVAL_MS * 2);
    crossBreakpoint(false);

    expect(vi.getTimerCount()).toBe(0);
    expect(fake.pubads.refresh).not.toHaveBeenCalled();
  });

  it('não define o slot se for removido antes de a GPT carregar', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);

    window.bannerGptQa1?.destroy();
    fake.finishLoading();

    expect(fake.googletag.defineSlot).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('permite montar o banner de novo depois de remover', () => {
    const fake = createFakeGoogletag();
    runBanner(fake);
    fake.finishLoading();
    window.bannerGptQa1?.destroy();

    runBanner(fake);

    expect(document.querySelectorAll('#banner-gpt-qa1')).toHaveLength(1);
    expect(fake.googletag.defineSlot).toHaveBeenCalledTimes(2);
    expect(fake.googletag.display).toHaveBeenCalledTimes(2);
    expect(document.querySelectorAll(`script[src="${GPT_URL}"]`)).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(1);
  });
});
