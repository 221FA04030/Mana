import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { cardClass } from '../../components/surfaces.js';
import { useMe } from '../auth/useAuth.js';

/** An invitation to write, looking like the box it opens. */
export function Composer() {
  const { user } = useMe();
  return (
    <Link to="/community/new" className={`group flex items-center gap-3 p-3 ${cardClass}`}>
      <Photo
        src={user?.avatarUrl}
        icon="person_fill"
        iconSize={22}
        tile="green"
        className="h-10 w-10 rounded-full"
      />
      <span className="flex h-10 min-w-0 flex-1 items-center rounded-full bg-surface-soft px-4 text-body text-ink-muted">
        <span className="truncate">What would you like to share or ask?</span>
      </span>
      <Icon name="photo_camera" size={22} className="text-brand-green" />
    </Link>
  );
}
