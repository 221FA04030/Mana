import { Link } from 'react-router-dom';
import { postedBy } from '../config/publicRoles.js';
import { joinParts } from '../lib/format.js';
import { Photo } from './Photo.jsx';
import { RoleBadge } from './RoleBadge.jsx';

/** Who wrote or listed something with their badge, linking to their public page. `isPoster` adds "Posted by Creator". */
export function Author({ person, note, isPoster = false }) {
  const line = joinParts(isPoster && postedBy(person), note);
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
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="max-w-full truncate text-body leading-tight font-bold">{person.name}</span>
          <RoleBadge person={person} />
        </span>
        {line && <span className="mt-0.5 block text-caption text-ink-muted">{line}</span>}
      </span>
    </Link>
  );
}
