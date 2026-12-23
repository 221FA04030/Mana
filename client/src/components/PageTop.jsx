import { BackButton } from './BackButton.jsx';
import { HeadingMark, PageHeading } from './Heading.jsx';

/** The top of every page without a photo heading: the way back and the page's title, once it is known. `actions` are round buttons at its end. */
export const PageTop = ({ title, isMarked = false, actions }) => (
  <div className="flex min-h-10 items-center gap-1">
    <BackButton />
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      {isMarked && <HeadingMark />}
      {title && <PageHeading>{title}</PageHeading>}
    </div>
    {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
  </div>
);
