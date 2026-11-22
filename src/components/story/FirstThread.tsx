import { FIRST_THREAD, KNOT, LEAVE, LEAVE_HOLD, VIEW_H, VIEW_W } from './firstThread.ts';

/**
 * "The First Thread": three strands, one under each destination name, gather at a knot
 * and twist into the woven gold thread. Purely decorative: hidden from
 * assistive technology (the destination names are the HTML text above it), with nothing
 * focusable. It is ordinary SVG, so it shows with or without WebGL. Each stroke has a
 * normalised `pathLength`, so the opening sequence can draw it with a dash offset; at rest
 * it has no dashes and renders exactly as before.
 */
export function FirstThread() {
  const [kx, ky] = KNOT;
  const knot = 4;
  return (
    <svg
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
      </defs>
      <g className="first-thread__strands">
        {FIRST_THREAD.strands.map((d, index) => (
          <path key={index} d={d} pathLength={1} />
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
      {/* The first knot, drawn like the chapter knots: a small diamond. */}
      <path
        className="first-thread__knot"
        d={`M${kx} ${ky - knot}L${kx + knot} ${ky}L${kx} ${ky + knot}L${kx - knot} ${ky}Z`}
      />
    </svg>
  );
}
