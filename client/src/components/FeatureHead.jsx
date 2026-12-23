import { BackButton } from './BackButton.jsx';
import { PageHeading } from './Heading.jsx';
import { SitePhoto } from './SitePhoto.jsx';

/** The small photograph beside a page's name. */
export const HeadPhoto = ({ name }) => (
  <SitePhoto
    key={name}
    name={name}
    alt=""
    isMain
    sizes="9rem"
    className="ml-2 h-16 w-20 shrink-0 rounded-card shadow-card xs:h-20 xs:w-24 md:h-24 md:w-36"
  />
);

/** The top of a feature's page or form: the way back, its name, one line about it and a small photograph. `isFloating`: a white Back button, on leaves. `picture` is a
 * drawing in the photograph's place. */
export const FeatureHead = ({ photo, title, about, isFloating = false, picture }) => (
  <header className={`flex min-h-10 items-center ${isFloating ? 'gap-3' : 'gap-1'}`}>
    <BackButton isFloating={isFloating} />
    <div className="min-w-0 flex-1">
      {title && <PageHeading>{title}</PageHeading>}
      {about && <p className="text-body break-words text-ink-muted">{about}</p>}
    </div>
    {picture && (
      <img src={picture} alt="" width={160} height={116} className="h-20 w-auto shrink-0 xs:h-24" />
    )}
    {photo && <HeadPhoto name={photo} />}
  </header>
);
