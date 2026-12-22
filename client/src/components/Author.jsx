import { Link } from 'react-router-dom';
import { Photo } from './Photo.jsx';

/** Who wrote or listed something, linking to their public page. */
export function Author({ person, note }) {
  return (
    <Link to={`/people/${person.id}`} className="flex min-w-0 items-center gap-2.5 rounded-control">
      <Photo
        src={person.avatarUrl}
        icon="person_fill"
        iconSize={20}
        tile="green"
        className="h-9 w-9 rounded-full"
      />
      <span className="min-w-0">
        <span className="block truncate text-body leading-tight font-bold">{person.name}</span>
        {note && <span className="block truncate text-caption text-ink-muted">{note}</span>}
      </span>
    </Link>
  );
}
