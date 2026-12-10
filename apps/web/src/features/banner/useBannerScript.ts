import { useEffect } from 'react';

export const BANNER_SCRIPT_URL = '/banner-demo/banner-gpt.js';

declare global {
  interface Window {
    bannerGptQa1?: { destroy: () => void };
  }
}

function destroyBanner() {
  window.bannerGptQa1?.destroy();
}

export function useBannerScript() {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = BANNER_SCRIPT_URL;
    script.async = false;
    document.body.appendChild(script);

    return () => {
      script.remove();
      if (window.bannerGptQa1) {
        destroyBanner();
      } else {
        script.addEventListener('load', destroyBanner, { once: true });
      }
    };
  }, []);
}
