import { Link } from 'react-router-dom';
import { pillButton } from './StateCard.jsx';

/** A page's title with its one main action. */
export function PageTop({ title, action }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3">
      <h1 className="text-[17px] font-extrabold break-words">{title}</h1>
      {action && (
        <Link to={action.to} className={`${pillButton} shrink-0`}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
