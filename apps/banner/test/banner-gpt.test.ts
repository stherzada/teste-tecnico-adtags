import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const GPT_URL = 'https://securepubads.g.doubleclick.net/tag/js/gpt.js';
const SLOT_ID = 'banner-gpt-qa1-slot';
const REFRESH_INTERVAL_MS = 30000;
const BANNER_SOURCE = readFileSync(resolve(import.meta.dirname, '../src/banner-gpt.js'), 'utf8');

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
  const pubads = { refresh: vi.fn() };
  const googletag = {
    cmd: [] as Command[] | { push: (...commands: Command[]) => void },
    sizeMapping: vi.fn(() => builder),
    defineSlot: vi.fn(() => slot),
    pubads: vi.fn(() => pubads),
    enableServices: vi.fn(),
    display: vi.fn(),
  };

  function finishLoading() {
    const queued = googletag.cmd as Command[];
    googletag.cmd = { push: (...commands) => commands.forEach((command) => command()) };
    queued.forEach((command) => command());
  }

  return { googletag, builder, mapping, slot, pubads, finishLoading };
}

type FakeGoogletag = ReturnType<typeof createFakeGoogletag>;

declare global {
  interface Window {
    googletag?: unknown;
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
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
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
