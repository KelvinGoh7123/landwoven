/**
 * The signature opening on the 3D Stage, "Living Thread" (Phase 6I.2). DESIGN_SYSTEM.md §10.
 *
 * On wide screens the hero's SVG thread (firstThread.ts) is handed to the 3D thread at one
 * joining point near the braid's exit, where the two run in the same direction:
 * - **Join:** the Stage's view is lens-shifted so a point of the 3D thread lands on that
 *   point of the braid, at a depth where the 3D braid is as wide on screen as the SVG
 *   braid. Towards the camera the 3D thread fades out there, and its plies taper to the
 *   SVG's line weight, so the two read as one thread. It follows the braid while the hero
 *   scrolls and lets go (`release`) as the camera starts towards Penang.
 * - **Draw:** on arrival the 3D thread draws on from the join into depth, after the SVG
 *   plies have drawn out of the knot (layout.css, "opening sequence").
 * - **Glint:** one travelling highlight runs once along the SVG braid (CSS) and on along
 *   the 3D thread.
 *
 * Times are milliseconds from the start of the hero's CSS sequence (Phase 8D.1B; it
 * starts as the page first renders, and the hero marks it on the navigation clock,
 * openingSequence.ts). `lateStart` alone is from navigation start. Depths are world z (the
 * thread runs away from the viewer along -z).
 */
export const OPENING_STAGE = {
  /** The point of the SVG braid's centre line where the 3D thread joins (its user units). */
  anchor: { t: 0.93 },
  /**
   * The 3D braid's width on screen at the join, as a multiple of the SVG braid's (its ply
   * amplitude plus the widest stroke, scaled with the artwork).
   */
  widthMatch: 1,
  /** Depths searched for that width (near, far). */
  joinRange: [3, -6] as const,
  /** Over this depth around the join the 3D thread fades in (the SVG thread fading out). */
  fadeIn: 0.6,
  /** Over this depth beyond the join its plies widen to full and reach full opacity. */
  taperLength: 1.6,
  /** The 3D thread's opacity at the join: the SVG plies are drawn at 60–100%. */
  joinOpacity: 0.8,
  /**
   * The 3D plies' tube radius at the join, as a fraction of their own: the SVG plies are
   * 1–1.6px lines, a third of the 3D plies' apparent weight there.
   */
  taper: 0.38,
  /**
   * The handover as the hero scrolls away, in screens of scroll (smooth in between). The
   * camera starts towards Penang at about 0.2 of a screen; until `out` begins the 3D
   * thread follows the braid. Then:
   * - `out`: the joined 3D thread fades away, leaving the braid's own fade-out;
   * - `release`: unseen, the join lets go (the lens returns to its framing, the cut
   *   towards the camera is lifted);
   * - `in`: the 3D thread emerges again in its own framing, with the threshold arcade
   *   (THRESHOLD.visible.desktopIn), as it did before Phase 6I.2.
   * From 0.7 of a screen on, the Stage is exactly as before.
   */
  handover: { out: [0.26, 0.42], release: [0.42, 0.46], in: [0.48, 0.7] },
  /**
   * While it follows the braid upwards, the 3D thread is drawn shorter, so its far end
   * stays clear of the chapter rail: its far fade is scaled down in step with the scroll,
   * by `by` at `over` screens.
   */
  shorten: { by: 0.6, over: 0.25 },
  /**
   * The draw-on front: from the join into depth (beyond the far fade). It begins as the
   * SVG braid, drawing out of the knot (layout.css, 1230-1730ms), reaches the join.
   */
  draw: { start: 1550, end: 2650, to: -16 },
  /**
   * The 3D glint: a band of extra emission, `width` world units, peak gain `gain`. It
   * takes over from the SVG glint as that one reaches the join (layout.css, 1750-2450ms:
   * at about 2.2s, measured in the evidence frames; the dash then fades past the join).
   */
  glint: { start: 2230, end: 3830, to: -13, gain: 3, width: 0.8 },
  /**
   * A Stage that is ready only after this time (slow loading) shows the 3D thread whole;
   * before it, a late Stage starts the draw at once.
   */
  lateStart: 8000,
} as const;
