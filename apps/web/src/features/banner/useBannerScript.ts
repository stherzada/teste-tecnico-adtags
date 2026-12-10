import { useEffect } from 'react';

export const BANNER_SCRIPT_URL = '/banner-demo/banner-gpt.js';

interface BannerApi {
  destroy: () => void;
}

declare global {
  interface Window {
    bannerGptQa1?: BannerApi;
  }
}

let bannerSource: Promise<string> | null = null;

function loadBannerSource() {
  bannerSource ??= fetch(BANNER_SCRIPT_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    })
    .catch((error: unknown) => {
      bannerSource = null;
      throw error;
    });
  return bannerSource;
}

export function useBannerScript() {
  useEffect(() => {
    let cancelled = false;
    let ownBanner: BannerApi | undefined;

    loadBannerSource()
      .then((source) => {
        if (cancelled) return;
        const existingBanner = window.bannerGptQa1;
        new Function(source)();
        if (!existingBanner) ownBanner = window.bannerGptQa1;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      ownBanner?.destroy();
    };
  }, []);
}
