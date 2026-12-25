import { publicRole } from '../config/publicRoles.js';
import { Badge } from './Badge.jsx';
import { Icon } from './Icon.jsx';

/** Member, Creator, Admin: who someone is, beside their name. `person` is an author or profile from the API. */
export function RoleBadge({ person }) {
  const role = publicRole(person?.role);
  if (!role) return null;
  return (
    <Badge tone={role.tone}>
      <span className="flex items-center gap-1 whitespace-nowrap">
        {role.icon && <Icon name={role.icon} size={12} />}
        {role.name}
      </span>
    </Badge>
  );
}
