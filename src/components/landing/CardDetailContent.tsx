import { Check } from 'lucide-react';
import type { CardDetail } from './content';
import { CtaArrow, CtaLink, Screenshot } from './primitives';

/** Body of a card's dialog: explanation, key points, an optional real screenshot and how it was verified. */
export function CardDetailContent({ detail }: { detail: CardDetail }) {
  return (
    <>
      <p className="text-base leading-relaxed text-lp-fg-muted">{detail.body}</p>
      <ul className="mt-5 space-y-3">
        {detail.points.map((point) => (
          <li key={point} className="flex gap-3 text-sm leading-relaxed text-lp-fg">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-lp-fg" aria-hidden="true" />
            {point}
          </li>
        ))}
      </ul>
      {detail.image && (
        <Screenshot
          src={detail.image.src}
          alt={detail.image.alt}
          width={detail.image.width}
          height={detail.image.height}
          mobile={detail.image.mobile}
          className="mx-auto mt-6 max-w-[16rem] sm:max-w-none"
        />
      )}
      {detail.evidence && (
        <p className="mt-6 rounded-lg border border-lp-border bg-lp-bg-alt px-4 py-3 text-sm text-lp-fg-muted">
          <span className="font-semibold text-lp-fg">How it was verified: </span>
          {detail.evidence}
        </p>
      )}
    </>
  );
}

/** Dialog footer linking to the feature in the demo. */
export function CardDetailFooter({ detail }: { detail: CardDetail }) {
  if (!detail.link) return null;
  return (
    <CtaLink to={detail.link.to} size="md" className="w-full sm:w-auto">
      {detail.link.label}
      <CtaArrow className="h-4 w-4" />
    </CtaLink>
  );
}
