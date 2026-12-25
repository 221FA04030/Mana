import { BackButton } from './BackButton.jsx';
import { PageHeading } from './Heading.jsx';

/** The top of every page without a photo heading: the way back and the page's title, once it is known. `actions` are round buttons at its end. */
export const PageTop = ({ title, actions }) => (
  <div className="flex min-h-10 items-center gap-1">
    <BackButton />
    <div className="min-w-0 flex-1">{title && <PageHeading>{title}</PageHeading>}</div>
    {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
  </div>
);
