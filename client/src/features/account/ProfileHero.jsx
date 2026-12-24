import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { HomePicture } from '../home/components/HomePicture.jsx';
import { AvatarPicker } from './AvatarPicker.jsx';
import { useActivityCounts, useAvatarChange } from './useProfile.js';
import { t } from '../../i18n/t.js';
import { inLanguage } from '../../lib/locale.js';
import { localityName } from '../../config/localities.js';

/** The clock tower on the right, fading into green under the words, with leaves over the corner. */
const Scenery = () => (
  <span aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
    <span className="absolute inset-y-0 right-0 w-4/5 sm:w-3/5">
      <HomePicture name="tenali-hero" isMain className="h-full w-full object-cover object-right" />
      <span className="absolute inset-0 bg-linear-to-r from-brand-green-deep via-brand-green-deep/75 via-60% to-brand-green-deep/10" />
      <span className="absolute inset-0 bg-linear-to-t from-brand-green-deep/60 to-transparent to-75%" />
    </span>
    <img src="/images/home/leaves-decoration.svg" alt="" className="absolute -top-6 -left-2 w-32 md:w-44" />
  </span>
);

function Avatar({ user, change }) {
  const canUpload = useAuthOptions()?.uploads;
  return (
    <span className="relative shrink-0">
      <Photo
        src={user.avatarUrl}
        alt=""
        icon="person_fill"
        iconSize={40}
        tile="green"
        isMain
        className="h-20 w-20 rounded-full border-3 border-surface md:h-24 md:w-24"
      />
      {canUpload && (
        <AvatarPicker
          onChoose={change.mutate}
          aria-label={change.isPending ? t('account.savingYourPhoto') : t('account.changePhoto')}
          disabled={change.isPending}
          className="absolute -right-1.5 -bottom-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface text-brand-green shadow-card before:absolute before:-inset-1.5 hover:bg-tile-green"
        >
          {change.isPending ? <Spinner size="sm" /> : <Icon name="photo_camera" size={18} />}
        </AvatarPicker>
      )}
    </span>
  );
}

const COUNTS = [
  {
    key: 'posts',
    get label() {
      return t('common.posts');
    },
    icon: 'article',
  },
  {
    key: 'likes',
    get label() {
      return t('common.likes2');
    },
    icon: 'favorite',
  },
  {
    key: 'saved',
    get label() {
      return t('common.saved');
    },
    icon: 'bookmark',
  },
  {
    key: 'comments',
    get label() {
      return t('common.comments2');
    },
    icon: 'comment',
  },
];
const compact = inLanguage(Intl.NumberFormat, 'en-IN', { notation: 'compact', maximumFractionDigits: 1 });

/** What the person has done. Until the numbers are known there is a dash, never a made-up zero. */
function Counts() {
  const { data } = useActivityCounts();
  return (
    <dl
      aria-label={t('account.yourActivityInNumbers')}
      className="relative grid grid-cols-4 divide-x divide-border rounded-panel bg-surface py-3"
    >
      {COUNTS.map(({ key, label, icon }) => (
        <div key={key} className="flex min-w-0 flex-col-reverse items-center gap-0.5">
          <dt className="text-caption text-ink-muted xs:text-small">{label}</dt>
          <dd className="flex items-center gap-1.5 text-title leading-tight font-extrabold tabular-nums">
            <Icon name={icon} size={20} className="text-brand-green" />
            {data ? compact(data[key]) : '–'}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ProfileHero({ user }) {
  const change = useAvatarChange();
  return (
    <>
      <section
        aria-label={t('account.aboutYou')}
        className="relative overflow-hidden rounded-t-card rounded-b-panel bg-surface shadow-card"
      >
        {/* It goes on under the numbers, to show behind their round corners. */}
        <div className="relative -mb-6 flex min-h-46 flex-col overflow-hidden bg-brand-green-deep p-3 pb-10 text-on-color md:min-h-58 md:p-5 md:pb-11">
          <Scenery />
          <Button to="/profile/edit" variant="onPhoto" className="relative self-end">
            <Icon name="edit" size={18} />
            {t('account.editProfile')}
          </Button>
          <div className="relative mt-auto flex items-center gap-4 pl-1 md:gap-5">
            <Avatar user={user} change={change} />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="line-clamp-2 text-title leading-tight font-extrabold break-words md:text-headline">
                {user.name}
              </p>
              <p className="text-small break-words md:text-reading">{user.email}</p>
              <p className="flex items-center gap-1 text-small md:text-reading">
                <Icon name="location_on" size={16} className="text-lime-banner" />
                {user.locality
                  ? t('localities.placeInTenali', { place: localityName(user.locality) })
                  : t('common.tenaliAndhraPradesh')}
              </p>
            </div>
          </div>
        </div>
        <Counts />
      </section>
      <FormError error={change.error} />
    </>
  );
}
