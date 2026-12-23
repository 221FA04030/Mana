import { BackButton } from './BackButton.jsx';
import { HeadingMark, PageHeading } from './Heading.jsx';

/** The top of every page without a photo heading: the way back and the page's title, once it is known. */
export const PageTop = ({ title, isMarked = false }) => (
  <div className="flex min-h-10 items-center gap-1">
    <BackButton />
    <div className="flex min-w-0 items-center gap-2.5">
      {isMarked && <HeadingMark />}
      {title && <PageHeading>{title}</PageHeading>}
    </div>
  </div>
);
