import { useCallback, useEffect, useState } from 'react';

export function accountMenuId(accountId: number) {
  return `account-actions-${accountId}`;
}

export function useAccountMenu() {
  const [openId, setOpenId] = useState<number | null>(null);

  const toggle = useCallback((accountId: number) => {
    setOpenId((current) => (current === accountId ? null : accountId));
  }, []);

  const close = useCallback(() => setOpenId(null), []);

  useEffect(() => {
    if (openId === null) return;

    const menuId = accountMenuId(openId);
    const findToggle = () => document.querySelector<HTMLElement>(`[aria-controls="${menuId}"]`);

    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (document.getElementById(menuId)?.contains(target)) return;
      if (findToggle()?.contains(target)) return;
      setOpenId(null);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      findToggle()?.focus();
      setOpenId(null);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openId]);

  return { openId, toggle, close };
}
