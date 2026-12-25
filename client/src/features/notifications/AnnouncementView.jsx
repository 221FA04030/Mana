import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { panelClass } from '../../components/surfaces.js';
import { Description } from '../../components/Page.jsx';
import { formatMoment } from '../../lib/format.js';
import { ANNOUNCEMENT_TYPES, PRIORITIES, PRIORITY_TONES } from './words.js';

const EDGES = { important: 'border-l-4 border-l-warning', urgent: 'border-l-4 border-l-coral-red' };

/** A page of this site opens here, anywhere else in a tab of its own. */
const linkTo = (url) =>
  url.startsWith('/') ? { to: url } : { href: url, target: '_blank', rel: 'noreferrer nofollow' };

/** An announcement as members read it; administrators see the same before it is sent. */
export function AnnouncementView({ item }) {
  const { title, body, type, priority, photos, actionText, actionUrl, sentAt } = item;
  return (
    <article className={`flex flex-col gap-3 overflow-hidden p-4 ${panelClass} ${EDGES[priority] ?? ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="green">{ANNOUNCEMENT_TYPES[type]}</Badge>
        {PRIORITY_TONES[priority] && <Badge tone={PRIORITY_TONES[priority]}>{PRIORITIES[priority]}</Badge>}
        {sentAt && <span className="text-small text-ink-muted">{formatMoment(sentAt)}</span>}
      </div>
      <SectionHeading>{title}</SectionHeading>
      {photos[0] && (
        <img src={photos[0].url} alt="" className="max-h-96 w-full rounded-card object-contain" />
      )}
      <Description>{body}</Description>
      {actionUrl && (
        <Button size="lg" className="self-start" {...linkTo(actionUrl)}>
          {actionText}
        </Button>
      )}
    </article>
  );
}
