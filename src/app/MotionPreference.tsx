/**
 * Motion preference (PROJECT_PLAN.md §5.3, DESIGN_SYSTEM.md §6).
 *
 * The effective setting starts from the OS `prefers-reduced-motion` preference. A choice
 * made with the Motion toggle overrides it and is saved in localStorage when storage is
 * available. The effective value is mirrored to `<html data-motion="reduced|full">`, which
 * globals.css uses for its reduced-motion rules, so CSS and JS always agree.
 *
 * Phase 2 scenes read `useMotionPreference().reducedMotion` to choose the static path.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { readStorage, writeStorage } from '../lib/storage.ts';

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
export const MOTION_STORAGE_KEY = 'landwoven:motion';

type MotionChoice = 'reduced' | 'full';

export interface MotionPreference {
  /** The effective setting: true when motion should be reduced. */
  reducedMotion: boolean;
  /** Whether the effective setting comes from the OS or from the user's explicit choice. */
  source: 'system' | 'user';
  setReducedMotion: (reduced: boolean) => void;
}

const MotionPreferenceContext = createContext<MotionPreference | null>(null);

function subscribeToSystem(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function systemPrefersReduced(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function readStoredChoice(): MotionChoice | null {
  const value = readStorage(MOTION_STORAGE_KEY);
  return value === 'reduced' || value === 'full' ? value : null;
}

export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const systemReduced = useSyncExternalStore(subscribeToSystem, systemPrefersReduced, () => false);
  const [choice, setChoice] = useState<MotionChoice | null>(readStoredChoice);

  const reducedMotion = choice === null ? systemReduced : choice === 'reduced';

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = reducedMotion ? 'reduced' : 'full';
    return () => {
      delete root.dataset.motion;
    };
  }, [reducedMotion]);

  const setReducedMotion = useCallback((reduced: boolean) => {
    const next: MotionChoice = reduced ? 'reduced' : 'full';
    setChoice(next);
    writeStorage(MOTION_STORAGE_KEY, next); // Best effort: failure keeps the in-memory choice.
  }, []);

  const value = useMemo<MotionPreference>(
    () => ({ reducedMotion, source: choice === null ? 'system' : 'user', setReducedMotion }),
    [reducedMotion, choice, setReducedMotion],
  );

  return <MotionPreferenceContext value={value}>{children}</MotionPreferenceContext>;
}

export function useMotionPreference(): MotionPreference {
  const context = useContext(MotionPreferenceContext);
  if (!context) throw new Error('useMotionPreference must be used inside MotionPreferenceProvider');
  return context;
}
