import { useId } from 'react';
import { usePages } from '../lib/usePages.js';
import { SectionHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';

/**
 * A sideways row of what stands out: the best rated, what is on today, more like this. It is an extra, so with
 * nothing to show, or when it cannot load, it is simply not there. `keep` leaves some items out.
 */
export function PickRail({ title, icon, queryKey, path, query, keep = () => true, most = 8, children }) {
  const id = useId();
  const { items } = usePages(queryKey, path, query, { retry: false });
  const shown = items.filter(keep).slice(0, most);
  if (!shown.length) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Icon name={icon} size={20} className="text-brand-green" />
        <SectionHeading id={id}>{title}</SectionHeading>
      </div>
      <ul className="no-scrollbar relative -mx-4 flex snap-x snap-proximity scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 *:snap-start">
        {shown.map((item) => (
          <li key={item.id} className="w-pick shrink-0">
            {children(item)}
          </li>
        ))}
      </ul>
    </section>
  );
}
