import {
  ARRIVAL_H,
  ARRIVAL_PATHS,
  ARRIVAL_W,
  CLOSE_COLUMN,
  CLOSE_COLUMN_H,
  CLOSE_H,
  MEMORY_H,
  MEMORY_W,
  WOVEN_CLOSE,
  WOVEN_MEMORY,
  type WovenMemoryPaths,
} from './wovenMemory.ts';

/**
 * "The Woven Memory": the gold thread arrives from the Kuala Lumpur journey and resolves
 * into three strands, one for each remembered place ("arrive"); below them the three
 * strands gather into the closing knot above the tagline ("close"). Each part has two
 * static drawings, one per layout (CSS shows one): across the three memories when they
 * sit side by side, or along the rule beside them when they are stacked. Purely
 * decorative: hidden from assistive technology, with nothing focusable. Ordinary SVG, so
 * it shows with or without WebGL.
 */
export function WovenMemory({ part }: { part: 'arrive' | 'close' }) {
  return part === 'arrive' ? (
    <>
      <Thread
        part={part}
        variant="row"
        width={MEMORY_W}
        height={MEMORY_H}
        paths={WOVEN_MEMORY}
        fadeIn
      />
      <Thread
        part={part}
        variant="column"
        width={ARRIVAL_W}
        height={ARRIVAL_H}
        paths={ARRIVAL_PATHS}
        fadeIn
      />
    </>
  ) : (
    <>
      <Thread
        part={part}
        variant="row"
        width={MEMORY_W}
        height={CLOSE_H}
        paths={WOVEN_CLOSE}
        fadeIn
      />
      <Thread
        part={part}
        variant="column"
        width={ARRIVAL_W}
        height={CLOSE_COLUMN_H}
        paths={CLOSE_COLUMN}
      />
    </>
  );
}

function Thread({
  part,
  variant,
  width,
  height,
  paths,
  fadeIn = false,
}: {
  part: 'arrive' | 'close';
  variant: 'row' | 'column';
  width: number;
  height: number;
  paths: WovenMemoryPaths;
  /** Fade the strokes in from the top edge (where they leave the 3D thread or a memory). */
  fadeIn?: boolean;
}) {
  const gradient = `woven-memory-${part}-${variant}`;
  return (
    <svg
      className={`woven-memory woven-memory--${part} woven-memory--${variant}`}
      viewBox={`0 0 ${width} ${height}`}
      // Stretched to its box, so the strands follow the columns at every width.
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {fadeIn ? (
        <defs>
          <linearGradient
            id={gradient}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1="0"
            y2={height * 0.4}
          >
            <stop offset="0" className="woven-memory__stop woven-memory__stop--clear" />
            <stop offset="1" className="woven-memory__stop" />
          </linearGradient>
        </defs>
      ) : null}
      <g className="woven-memory__strokes" stroke={fadeIn ? `url(#${gradient})` : undefined}>
        {paths.core ? <path className="woven-memory__core" d={paths.core} /> : null}
        {paths.plies.map((d, index) => (
          <path key={index} className={`woven-memory__ply woven-memory__ply--${index}`} d={d} />
        ))}
      </g>
    </svg>
  );
}
