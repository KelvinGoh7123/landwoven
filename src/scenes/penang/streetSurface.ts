/**
 * The Penang street's procedural surface types: a per-instance attribute that
 * streetMaterial.ts turns into material character (Phase 8C.4: in its own module, so the
 * street can be built without the shader code).
 */
export const SURFACE = {
  plaster: 0,
  louvre: 1,
  boards: 2,
  tile: 3,
  floor: 4,
  stone: 5,
  vent: 6,
  /** Glazed ceramic ventilation grilles under a window band (Phase 8C.4). */
  grille: 7,
} as const;
export type Surface = (typeof SURFACE)[keyof typeof SURFACE];
