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
    <StepCard icon="call" title="Contact Details">
      <Field
        label={<AskLabel>{phoneLabel}</AskLabel>}
        name="phone"
        mark="call"
        type="tel"
        maxLength={20}
        hint="Everyone can see and call this number"
        defaultValue={phone ?? undefined}
        error={errors.phone}
      />
    </StepCard>
  </>
);

/** Every form whose content an admin checks, step by step. `toBody(form, photos)` is what the API is sent. */
export function ReviewedForm({ kind, item, toBody, ...wizard }) {
  const navigate = useNavigate();
  const save = useSaveReviewed(kind, item);
  const send = (form, photos, onError) =>
    save.mutate(toBody(form, photos), {
      onError,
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
      submit="Send for approval"
      editNote="Your changes are checked first. Until then this is not shown to others."
    />
  );
}

function OwnedItem({ kind, icon, children }) {
  const { id } = useParams();
  return (
    <DetailState
      query={useReviewed(kind, id)}
      icon={icon}
      missing={`This ${kind.noun} is no longer here`}
      back={{ to: `/activity?tab=${kind.list}`, label: 'Go to Activity' }}
    >
      {(item) =>
        item.isMine ? (
          children(item)
        ) : (
          <StateCard icon={icon} title={`Only its owner can edit this ${kind.noun}`} />
        )
      }
    </DetailState>
  );
}

/** The edit page of any reviewed kind: `children(item)` shows only to its owner. */
export const EditReviewed = ({ kind, icon, children }) => (
  <SignedIn
    title={`Edit ${kind.noun}`}
    icon={icon}
    reason={`Sign in to edit your ${kind.noun}.`}
    about="Change what you need, then send it again"
  >
    {() => (
      <OwnedItem kind={kind} icon={icon}>
        {children}
      </OwnedItem>
    )}
  </SignedIn>
);
