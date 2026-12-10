import { useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

import { dismissToast, getToast, subscribeToast } from '../../utils/toastify';
import styles from './styles.module.scss';

export const TOAST_DURATION_MS = 6000;

const ICON_PATHS = {
  success: 'M6.5 10.25L8.75 12.5L13.5 7.5',
  error: 'M7 7L13 13M13 7L7 13',
};

export function Toast() {
  const notice = useSyncExternalStore(subscribeToast, getToast, getToast);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => dismissToast(notice.id), TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return createPortal(
    <div className={styles.region} role="status" aria-live="polite">
      {notice && (
        <div key={notice.id} className={styles.toast} data-status={notice.status}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="9" stroke="currentColor" strokeWidth="1.5" />
            <path
              d={ICON_PATHS[notice.status]}
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{notice.message}</span>
        </div>
      )}
    </div>,
    document.body,
  );
}
