import type { Photograph } from '../../content/photographs.ts';

/**
 * Where a photograph's narrow crop (Photograph.narrow) takes over: below the 64rem layout
 * breakpoint (layout.css), where the plates stack in one column, on a portrait screen. A
 * short landscape screen (a phone on its side, or large text on a desktop) keeps the wide
 * crop, which the narrow one would make taller than the screen.
 */
export const NARROW_MEDIA = '(width < 64rem) and (orientation: portrait)';

/** Whether a photograph needs a <picture> (more than its WebP srcset). */
export const hasSources = (photo: Photograph) => Boolean(photo.avifSrcSet ?? photo.narrow);

/**
 * The <source> elements of a photograph's <picture>, before its WebP <img>: its narrow crop
 * on narrow screens (AVIF, then WebP; Phase 8C.2.4B), then its AVIF (Phase 8C.2.3). A
 * browser loads only the first source that matches, so a screen downloads only the crop
 * it shows, in the best format it supports.
 */
export function PhotoSources({
  photo,
  sizes,
  narrowSizes = sizes,
}: {
  photo: Photograph;
  /** The HTML sizes attribute of the wide image. */
  sizes: string;
  /** The HTML sizes attribute of the narrow crop, if it differs. */
  narrowSizes?: string;
}) {
  const narrow = photo.narrow;
  return (
    <>
      {narrow?.avifSrcSet ? (
        <source
          media={NARROW_MEDIA}
          type="image/avif"
          srcSet={narrow.avifSrcSet}
          sizes={narrowSizes}
        />
      ) : null}
      {narrow ? (
        <source media={NARROW_MEDIA} type="image/webp" srcSet={narrow.srcSet} sizes={narrowSizes} />
      ) : null}
      {photo.avifSrcSet ? (
        <source type="image/avif" srcSet={photo.avifSrcSet} sizes={sizes} />
      ) : null}
    </>
  );
}
