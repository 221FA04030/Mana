import { quietButton } from './PagedList.jsx';
import { pillButton } from './StateCard.jsx';

const wide = 'inline-flex h-11 flex-1 items-center justify-center';

/** Call and Directions, each only when there is something to call or go to. */
export function ContactLinks({ phone, where, isMain = true }) {
  const destination = [...where.filter(Boolean), 'Tenali, Andhra Pradesh'].join(', ');
  return (
    <div className="flex gap-2">
      {phone && (
        <a href={`tel:${phone}`} className={`${isMain ? pillButton : quietButton} ${wide}`}>
          Call
        </a>
      )}
      {where[0] && (
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`}
          target="_blank"
          rel="noreferrer"
          className={`${quietButton} ${wide}`}
        >
          Directions
        </a>
      )}
    </div>
  );
}
