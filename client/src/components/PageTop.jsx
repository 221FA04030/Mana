import { Button } from './Button.jsx';
import { PageHeading } from './Heading.jsx';

/** A page's title with its one main action. */
export function PageTop({ title, action }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3">
      <PageHeading>{title}</PageHeading>
      {action && (
        <Button to={action.to} className="shrink-0">
          {action.label}
        </Button>
      )}
    </div>
  );
}
