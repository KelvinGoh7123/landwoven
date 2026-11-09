/**
 * Volume 01 — minimal chapter metadata (PROJECT_PLAN.md §1.3, §3).
 *
 * This is the single source for chapter identity and order. Phase 1 Step 6 extends it
 * with section content; beats, camera keyframes and hotspots arrive in later phases.
 * Chapter ids are typed from the design tokens, so every chapter must have a palette.
 */
import type { ChapterId } from '../styles/tokens.ts';

export interface ChapterMeta {
  id: ChapterId;
  /** Two-digit chapter numeral, e.g. "01". */
  number: string;
  place: string;
  title: string;
}

export interface VolumeMeta {
  number: string;
  title: string;
  chapters: readonly ChapterMeta[];
}

export const volume01: VolumeMeta = {
  number: '01',
  title: 'Threads of the Peninsula',
  chapters: [
    { id: 'penang', number: '01', place: 'Penang', title: 'The Streets of Memory' },
    { id: 'perak', number: '02', place: 'Perak', title: 'The Echoes of Time' },
    { id: 'kuala-lumpur', number: '03', place: 'Kuala Lumpur', title: 'Between Two Worlds' },
  ],
};
