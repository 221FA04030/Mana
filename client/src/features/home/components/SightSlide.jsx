import { Icon } from '../../../components/Icon.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { t } from '../../../i18n/t.js';

/** A photograph of a place in Tenali with its name on it, and nothing else. The admin's preview is this too. */
export const SightSlide = ({ name, imageUrl, isMain }) => (
  <>
    <Photo
      src={imageUrl}
      icon="photo_camera"
      iconSize={48}
      tile="green"
      isMain={isMain}
      className="h-full w-full"
    />
    <span className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-scrim/80 via-scrim/20 via-45% to-transparent to-75% p-4 text-on-color md:p-8">
      <span className="line-clamp-2 text-headline leading-tight font-extrabold break-words">{name}</span>
      <span className="mt-1 flex items-center gap-1 text-small font-medium md:text-reading">
        <Icon name="location_on" size={16} />
        {t('common.tenaliAndhraPradesh')}
      </span>
    </span>
  </>
);
