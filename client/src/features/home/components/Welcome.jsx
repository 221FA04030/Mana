import { PageHeading } from '../../../components/Heading.jsx';
import { formatToday, greeting } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';

/** Today's date and a greeting by name, as Tenali's clock has it. */
export function Welcome() {
  const { user } = useMe();
  return (
    <div className="px-4">
      <p className="text-small font-semibold text-ink-muted">{formatToday()}</p>
      <PageHeading>{user?.name ? `${greeting()}, ${user.name}` : greeting()}</PageHeading>
    </div>
  );
}
