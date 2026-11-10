import type { RichText as RichTextContent } from '../../content/story.ts';

/** Renders content text; Malay terms get lang="ms" (PROJECT_PLAN.md §5.3) and italics. */
export function RichText({ text }: { text: RichTextContent }) {
  return text.map((part, index) =>
    typeof part === 'string' ? (
      part
    ) : (
      <i key={index} lang="ms">
        {part.ms}
      </i>
    ),
  );
}
