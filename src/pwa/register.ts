import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

/** Prompt-based updates: never reload automatically (NFR-14). */
interface PwaState { offlineReady: boolean; needRefresh: boolean }
let state: PwaState = { offlineReady: false, needRefresh: false };
const listeners = new Set<() => void>();
let updateSW: ((reload?: boolean) => Promise<void>) | null = null;
const set = (p: Partial<PwaState>) => { state = { ...state, ...p }; listeners.forEach((l) => l()); };

export function initPwa(): void {
  if (!('serviceWorker' in navigator)) return;
  updateSW = registerSW({
    onOfflineReady: () => set({ offlineReady: true }),
    onNeedRefresh: () => set({ needRefresh: true }),
    onRegisterError: () => { /* offline-ready simply stays false */ },
  });
}

export function applyUpdate(): Promise<void> | undefined { return updateSW?.(true); }

export function usePwa(): PwaState {
  const [s, setS] = useState(state);
  useEffect(() => {
    const l = () => setS(state);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return s;
}
