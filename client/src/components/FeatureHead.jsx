import { BackButton } from './BackButton.jsx';
import { Button } from './Button.jsx';
import { PageHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';
import { SitePhoto } from './SitePhoto.jsx';

/** The top of a feature's page: its photograph, its name, one line about it and its main action. */
export function FeatureHead({ photo, title, about, action }) {
  return (
    <header className="relative isolate flex min-h-card-update-tall flex-col justify-center overflow-hidden rounded-panel bg-forest shadow-card md:min-h-feature">
      <span aria-hidden="true" className="absolute inset-y-0 right-0 -z-1 w-7/10 md:w-3/5">
        <SitePhoto
          key={photo}
          name={photo}
          alt=""
          isMain
          sizes="(min-width: 64rem) 38rem, 70vw"
          className="h-full w-full"
        />
        <span className="absolute inset-0 bg-linear-to-r from-forest via-forest/70 via-45% to-transparent to-85%" />
      </span>
      <div className="flex max-w-7/10 flex-col items-start gap-1.5 p-5 text-surface md:max-w-1/2 md:p-8">
        <div className="-mt-1 flex items-center gap-1">
          <BackButton isOnPhoto />
          <PageHeading>{title}</PageHeading>
        </div>
        <p className="text-small leading-snug font-medium md:text-reading">{about}</p>
        {action && (
          <Button to={action.to} variant="bright" className="mt-2">
            <Icon name="add" size={18} />
            {action.label}
          </Button>
        )}
      </div>
    </header>
  );
}
