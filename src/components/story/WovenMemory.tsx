import type { CSSProperties } from 'react';
import {
  BRAID_COLUMN,
  BRAID_ROW,
  type BraidGeometry,
  LINK_H,
  LINK_W,
  linkPaths,
  MEMORY_H,
  MEMORY_W,
  WOVEN_MEMORY,
  type WovenMemoryPaths,
} from './wovenMemory.ts';

/*
 * The epilogue's thread ("The Eternal Thread", Phase 8D.1C.2). Purely decorative: every
 * drawing is hidden from assistive technology, with nothing focusable, and is ordinary
 * SVG, so it shows with or without WebGL. The reader's scroll draws it (layout.css);
 * without that it is simply complete. Each part has a drawing per layout (CSS shows one):
 * across the band of memories from 72rem, or down the centre axis of the stacked column.
 */

/** The returning thread: dividing over the band, or one line down to Penang's knot. */
export function WovenArrival() {
  return (
    <>
      <Strands
        className="woven-memory woven-memory--arrive woven-memory--row"
        width={MEMORY_W}
        height={MEMORY_H}
        paths={WOVEN_MEMORY}
        fade="woven-arrive-row"
      />
      <Strands
        className="woven-memory woven-memory--arrive woven-memory--column woven-link"
        width={LINK_W}
        height={LINK_H}
        paths={linkPaths(1)}
        fade="woven-arrive-column"
      />
    </>
  );
}

/**
 * The thread between two stacked memories, carrying a strand for each memory passed (one
 * after Penang, two after Perak), from the knot under one memory to the knot above the next.
 */
export function WovenLink({ strands }: { strands: number }) {
  return (
    <Strands
      className="woven-memory woven-memory--column woven-link"
      width={LINK_W}
      height={LINK_H}
      paths={linkPaths(strands)}
      knot
    />
  );
}

function Strands({
  className,
  width,
  height,
  paths,
  fade,
  knot = false,
}: {
  className: string;
  width: number;
  height: number;
  paths: WovenMemoryPaths;
  /** A gradient id: the strokes fade in from the top edge (where the thread returns). */
  fade?: string;
  /** A small knot where the strands leave the memory above. */
  knot?: boolean;
}) {
  const c = width / 2;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      {fade ? (
        <defs>
          <linearGradient
            id={fade}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1="0"
            y2={Math.min(height * 0.4, 64)}
          >
            <stop offset="0" className="woven-memory__stop woven-memory__stop--clear" />
            <stop offset="1" className="woven-memory__stop" />
          </linearGradient>
        </defs>
      ) : null}
      <g className="woven-memory__strokes" stroke={fade ? `url(#${fade})` : undefined}>
        {paths.plies.map((d, index) => (
          <path
            key={index}
            className={`woven-memory__ply woven-memory__ply--${index}`}
            d={d}
            // Drawn along its own length, whatever that is (layout.css).
            pathLength={1}
          />
        ))}
      </g>
      {knot ? <path className="woven-memory__knot" d={diamond(c, 0, 4.5)} /> : null}
    </svg>
  );
}

const round = (n: number) => Math.round(n * 10000) / 10000;

const diamond = (x: number, y: number, r: number) =>
  `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`;

/**
 * The braid (the close): the three strands, one from each memory, are plaited into one
 * and resolve into LANDWOVEN's diamond. Each strand is drawn in pieces cut between its
 * crossings (wovenMemory.ts): the pieces that pass under first, then those that pass
 * over, each over a casing of the background that parts the strand beneath, so every
 * crossing reads over-and-under. Each piece carries its share of the drawing (--from,
 * --to) and of the travelling highlight (--glint, --glint-from, --glint-to). Each strand
 * is drawn in its own restrained metallic tone (Phase 8D.1C.3): a little deeper where it
 * leaves its memory, its own gold through the weave, catching a soft sheen midway and
 * again where it gathers into the diamond. The tone is fixed to the drawing, so it is
 * static: only the reader's scroll draws and lights the thread.
 */
export function WovenBraid() {
  return (
    <>
      <Braid geometry={BRAID_ROW} variant="row" />
      <Braid geometry={BRAID_COLUMN} variant="column" />
    </>
  );
}

function Braid({ geometry, variant }: { geometry: BraidGeometry; variant: 'row' | 'column' }) {
  const { width, height, weaveIn, weaveOut, knot, pieces } = geometry;
  const halo = `braid-halo-${variant}`;
  const metal = (strand: number) => `braid-metal-${variant}-${strand}`;
  const at = (y: number) => round(y / height);
  const layer = (over: boolean) =>
    pieces
      .filter((piece) => piece.over === over)
      .map((piece, index) => (
        <g
          key={`${piece.strand}-${index}`}
          className={`braid__piece braid__strand--${piece.strand}`}
          style={
            {
              '--metal': `url(#${metal(piece.strand)})`,
              '--from': piece.from,
              '--to': piece.to,
              ...(piece.glint
                ? {
                    '--glint': piece.glint.length,
                    '--glint-from': piece.glint.from,
                    '--glint-to': piece.glint.to,
                  }
                : {}),
            } as CSSProperties
          }
        >
          {over ? <path className="braid__casing" d={piece.d} pathLength={1} /> : null}
          <path className="braid__line" d={piece.d} pathLength={1} />
          {piece.glint ? <path className="braid__glint" d={piece.d} pathLength={1} /> : null}
        </g>
      ));
  return (
    <svg
      className={`braid braid--${variant}`}
      viewBox={`0 0 ${width} ${height}`}
      // Where the diamond begins, down the drawing (its share of the scroll; layout.css).
      style={{ '--knot-from': round((knot.y - knot.r) / height) } as CSSProperties}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={halo}>
          <stop offset="0" className="woven-memory__stop" />
          <stop offset="1" className="woven-memory__stop woven-memory__stop--clear" />
        </radialGradient>
        {[0, 1, 2].map((strand) => (
          <linearGradient
            key={strand}
            id={metal(strand)}
            className={`braid__strand--${strand}`}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="0"
            x2="0"
            y2={height}
          >
            <stop offset="0" className="braid__tone braid__tone--deep" />
            <stop offset={at(weaveIn)} className="braid__tone" />
            <stop
              offset={at((weaveIn + weaveOut) / 2)}
              className="braid__tone braid__tone--sheen"
            />
            <stop offset={at(weaveIn + (weaveOut - weaveIn) * 0.8)} className="braid__tone" />
            <stop offset="1" className="braid__tone braid__tone--sheen" />
          </linearGradient>
        ))}
      </defs>
      {/* The diamond's light: it rises once as the braid resolves, then settles. */}
      <circle
        className="braid__halo"
        cx={knot.x}
        cy={knot.y}
        r={knot.r * 5}
        fill={`url(#${halo})`}
      />
      {/* Answers the way back (hover or focus on "Return to the Beginning"). */}
      <circle
        className="braid__answer"
        cx={knot.x}
        cy={knot.y}
        r={knot.r * 4}
        fill={`url(#${halo})`}
      />
      <g className="braid__under">{layer(false)}</g>
      <g className="braid__over">{layer(true)}</g>
      {variant === 'column' ? (
        <path className="woven-memory__knot" d={diamond(width / 2, 0, 4.5)} />
      ) : null}
      <path className="braid__knot" d={diamond(knot.x, knot.y, knot.r)} />
      <path className="braid__heart" d={diamond(knot.x, knot.y, knot.r * 0.5)} />
    </svg>
  );
}
