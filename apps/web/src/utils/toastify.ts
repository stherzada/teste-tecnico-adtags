export type ToastStatus = 'success' | 'error';

export interface ToastNotice {
  id: number;
  message: string;
  status: ToastStatus;
}

interface CallToastifyOptions {
  message: string;
  status: ToastStatus;
}

let current: ToastNotice | null = null;
let lastId = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function callToastify({ message, status }: CallToastifyOptions) {
  lastId += 1;
  current = { id: lastId, message, status };
  emit();
}

export function dismissToast(id?: number) {
  if (!current || (id !== undefined && current.id !== id)) return;
  current = null;
  emit();
}

export function subscribeToast(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getToast() {
  return current;
}
