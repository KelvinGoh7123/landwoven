import { useLayoutEffect, useRef } from 'react';
import { FIRST_THREAD, KNOT, LEAVE, LEAVE_HOLD, STRAND_X, VIEW_H, VIEW_W } from './firstThread.ts';

/**
 * "The First Thread": three strands, one under each destination name, gather at a knot
 * and twist into the woven gold thread. Purely decorative: hidden from
 * assistive technology (the destination names are the HTML text above it), with nothing
 * focusable. It is ordinary SVG, so it shows with or without WebGL. The opening sequence
 * traces each strand and each ply of the braid along its own path, and runs the glint as
 * a dash along the normalised `pathLength` (layout.css); at rest there are no dashes.
 *
 * The strokes are non-scaling, so the browser measures their dashes on screen: a dash of
 * the whole normalised path covers only 1/scale of it on artwork drawn larger than its
 * viewBox (Phase 8D.1B). The artwork's drawn scale is measured once, as it first renders,
 * into `--thread-scale`, which the sequence's dashes are multiplied by (8D.1B signature
 * motion); the sequence plays once, so it is not re-measured.
 */
/** The convergence light's radius, and the strand nodes' half-size (user units). */
const HALO_R = 26;
const NODE = 2.5;

export function FirstThread() {
  const [kx, ky] = KNOT;
  const knot = 4;
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const element = svg.current;
    const width = element?.getBoundingClientRect().width ?? 0;
    if (element && width > 0) {
      element.style.setProperty('--thread-scale', (width / VIEW_W).toFixed(3));
    }
  }, []);
  return (
    <svg
      ref={svg}
      className="first-thread"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Strands rise out of the labels; the woven thread fades as it leaves. */}
        <linearGradient id="first-thread-rise" gradientUnits="userSpaceOnUse" y1="0" y2={ky}>
          <stop offset="0" className="first-thread__stop first-thread__stop--clear" />
          <stop offset="0.45" className="first-thread__stop" />
        </linearGradient>
        <linearGradient
          id="first-thread-leave"
          gradientUnits="userSpaceOnUse"
          x1={LEAVE.from}
          x2={LEAVE.to}
        >
          <stop offset="0" className="first-thread__stop" />
          <stop offset={LEAVE_HOLD} className="first-thread__stop first-thread__stop--hold" />
          <stop offset="1" className="first-thread__stop first-thread__stop--clear" />
        </linearGradient>
        {/* The convergence (Phase 8D.1B): a soft gold light where the three become one. */}
        <radialGradient id="first-thread-halo">
          <stop offset="0" className="first-thread__stop" />
          <stop offset="1" className="first-thread__stop first-thread__stop--clear" />
        </radialGradient>
      </defs>
      <g className="first-thread__strands">
        {FIRST_THREAD.strands.map((d, index) => (
          <path key={index} d={d} pathLength={1} />
        ))}
      </g>
      {/* Where each strand leaves its portal (Phase 8D.1B): a small gold node on the horizon. */}
      <g className="first-thread__nodes">
        {STRAND_X.map((x) => (
          <path key={x} d={`M${x} -${NODE}L${x + NODE} 0L${x} ${NODE}L${x - NODE} 0Z`} />
        ))}
      </g>
      <g className="first-thread__weave">
        <path className="first-thread__core" d={FIRST_THREAD.core} pathLength={1} />
        {FIRST_THREAD.plies.map((d, index) => (
          <path
            key={index}
            className={`first-thread__ply first-thread__ply--${index}`}
            d={d}
            pathLength={1}
          />
        ))}
      </g>
      {/*
        One travelling highlight along the woven thread, played once at the end of the
        opening sequence (and handed on to the 3D thread on wide screens). At rest it is
        invisible.
      */}
      <path className="first-thread__glint" d={FIRST_THREAD.core} pathLength={1} />
      {/*
        The convergence's light (Phase 8D.1B): it blooms once around the knot as the three
        strands meet, in the opening sequence; at rest it is invisible.
      */}
      <circle
        className="first-thread__halo"
        cx={kx}
        cy={ky}
        r={HALO_R}
        fill="url(#first-thread-halo)"
      />
      {/* The first knot, drawn like the chapter knots: a small diamond. */}
      <path
        className="first-thread__knot"
        d={`M${kx} ${ky - knot}L${kx + knot} ${ky}L${kx} ${ky + knot}L${kx - knot} ${ky}Z`}
      />
    </svg>
  );
}
