import { useNavigate, useParams } from 'react-router-dom';
import { AskLabel } from '../../components/AskLabel.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Field } from '../../components/Field.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { Wizard } from '../../components/Wizard.jsx';
import { SignedIn } from '../account/SignedIn.jsx';
import { StepCard } from '../listings/StepParts.jsx';
import { afterSaving } from '../submissions/submission.js';
import { useReviewed, useSaveReviewed } from './useReviewed.js';
import { t } from '../../i18n/t.js';

/** The last step of every such form: its photos and a phone number everyone can call. */
export const PhotosStep = ({
  purpose,
  title,
  hint,
  max = 8,
  phone,
  phoneLabel,
  errors,
  hasUploads,
  photos,
  onPhotos,
  onBusy,
  children,
}) => (
  <>
    {hasUploads && (
      <StepCard icon="photo_camera" title={title}>
        <PhotoPicker
          purpose={purpose}
          galleryTitle={title}
          hint={hint}
          max={max}
          photos={photos}
          onChange={onPhotos}
          onBusy={onBusy}
        />
        {errors.photoIds && (
          <p role="alert" className="text-small font-semibold text-coral-red">
            {errors.photoIds}
          </p>
        )}
      </StepCard>
    )}
    <StepCard icon="call" title={t('common.contactDetails')}>
      <Field
        label={<AskLabel>{phoneLabel}</AskLabel>}
        name="phone"
        mark="call"
        type="tel"
        maxLength={20}
        hint={t('common.everyoneCanSeeAndCall')}
        defaultValue={phone ?? undefined}
        error={errors.phone}
      />
      {children}
    </StepCard>
  </>
);

/**
 * Every form whose content an admin checks, step by step. `toBody(form, photos)` is what the API is sent, and
 * `boxOf(field)` the box a problem belongs to where the two have different names.
 */
export function ReviewedForm({ kind, item, toBody, boxOf = (field) => field, ...wizard }) {
  const navigate = useNavigate();
  const save = useSaveReviewed(kind, item);
  const send = (form, photos, onError) =>
    save.mutate(toBody(form, photos), {
      onError: (error) =>
        onError({
          fields: Object.fromEntries(
            Object.entries(error.fields ?? {}).map(([field, said]) => [boxOf(field), said]),
          ),
        }),
      onSuccess: ({ data }) => {
        const [to, state] = afterSaving(kind.key, data, !item);
        navigate(to, { replace: true, state });
      },
    });
  return (
    <Wizard
      {...wizard}
      isNew={!item}
      savedPhotos={item?.photos}
      save={save}
      send={send}
      submit={t('review.sendForApproval')}
      editNote={t('review.yourChangesAreCheckedFirst')}
    />
  );
}

function OwnedItem({ kind, icon, children }) {
  const { id } = useParams();
  return (
    <DetailState
      query={useReviewed(kind, id)}
      icon={icon}
      missing={t('review.thisNounIsNoLonger', { noun: kind.noun })}
      back={{ to: `/activity?tab=${kind.list}`, label: t('review.goToActivity') }}
    >
      {(item) =>
        item.isMine ? (
          children(item)
        ) : (
          <StateCard icon={icon} title={t('review.onlyItsOwnerCanEdit', { noun: kind.noun })} />
        )
      }
    </DetailState>
  );
}

/** The edit page of any reviewed kind: `children(item)` shows only to its owner. */
export const EditReviewed = ({ kind, icon, children }) => (
  <SignedIn
    title={t('common.editNoun', { noun: kind.noun })}
    icon={icon}
    reason={t('review.signInToEditYour', { noun: kind.noun })}
    about={t('review.changeWhatYouNeedThen')}
  >
    {() => (
      <OwnedItem kind={kind} icon={icon}>
        {children}
      </OwnedItem>
    )}
  </SignedIn>
);
