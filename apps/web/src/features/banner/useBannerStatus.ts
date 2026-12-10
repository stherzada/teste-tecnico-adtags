import { useEffect, useState } from 'react';

export const BANNER_SLOT_ID = 'banner-gpt-qa1-slot';
export const BANNER_REFRESH_INTERVAL_MS = 30000;
export const NO_AD_TIMEOUT_MS = 10000;

type SlotEvent = googletag.events.SlotRequestedEvent | googletag.events.SlotRenderEndedEvent;

function isBannerSlot(event: SlotEvent) {
  return event.slot.getSlotElementId() === BANNER_SLOT_ID;
}

function formatSize(event: googletag.events.SlotRenderEndedEvent) {
  if (event.isEmpty) return 'sem anúncio';
  return Array.isArray(event.size) ? event.size.join('x') : String(event.size);
}

export function useBannerStatus() {
  const [format, setFormat] = useState<string | null>(null);
  const [requests, setRequests] = useState(0);
  const [lastRequestAt, setLastRequestAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [waitedTooLong, setWaitedTooLong] = useState(false);
  const [adArrived, setAdArrived] = useState(false);

  useEffect(() => {
    const gpt = (window.googletag =
      window.googletag || ({ cmd: [] } as unknown as typeof googletag));
    let active = true;

    const handleRequested = (event: googletag.events.SlotRequestedEvent) => {
      if (!isBannerSlot(event)) return;
      setRequests((count) => count + 1);
      setLastRequestAt(Date.now());
    };

    const handleRenderEnded = (event: googletag.events.SlotRenderEndedEvent) => {
      if (!isBannerSlot(event)) return;
      setFormat(formatSize(event));
      if (!event.isEmpty) setAdArrived(true);
    };

    gpt.cmd.push(() => {
      if (!active) return;
      gpt.pubads().addEventListener('slotRequested', handleRequested);
      gpt.pubads().addEventListener('slotRenderEnded', handleRenderEnded);
    });

    return () => {
      active = false;
      gpt.cmd.push(() => {
        gpt.pubads().removeEventListener('slotRequested', handleRequested);
        gpt.pubads().removeEventListener('slotRenderEnded', handleRenderEnded);
      });
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setWaitedTooLong(true), NO_AD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return {
    format,
    noAdArrived: waitedTooLong && !adArrived,
    refreshes: Math.max(0, requests - 1),
    nextRefreshIn:
      lastRequestAt === null
        ? null
        : Math.max(0, Math.ceil((lastRequestAt + BANNER_REFRESH_INTERVAL_MS - now) / 1000)),
  };
}
