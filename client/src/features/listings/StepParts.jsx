import { useState } from 'react';
import { Field, TextArea } from '../../components/Field.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { cardClass } from '../../components/surfaces.js';
import { t } from '../../i18n/t.js';

/** A label's end: this must be answered, or need not be. */
export const Must = ({ children }) => (
  <>
    {children} <span className="text-coral-red">*</span>
  </>
);
export const Maybe = ({ children }) => (
  <>
    {children} <span className="font-normal text-ink-muted">{t('common.optional')}</span>
  </>
);

export const StepCard = ({ icon, title, children }) => (
  <section className={`flex flex-col gap-4 p-4 sm:p-5 ${cardClass}`}>
    <div className="flex items-center gap-3">
      <Icon name={icon} size={28} className="text-brand-green" />
      <SectionHeading>{title}</SectionHeading>
    </div>
    {children}
  </section>
);

/** Long text that shows how much of it is written. */
export function CountedText({ defaultValue = '', ...rest }) {
  const [count, setCount] = useState(defaultValue.length);
  return (
    <TextArea
      defaultValue={defaultValue}
      count={count}
      onChange={(event) => setCount(event.target.value.length)}
      {...rest}
    />
  );
}

/** The last step of every form. `noun` is what the photos are of. */
export function PhotosContactStep({
  title,
  noun,
  phoneHint,
  listing,
  errors,
  hasUploads,
  photos,
  onPhotos,
  onBusy,
}) {
  return (
    <>
      {hasUploads && (
        <StepCard icon="photo_camera" title={title}>
          <PhotoPicker
            purpose="listing"
            galleryTitle={title}
            hint={t('listings.addUpTo8Clear', { noun })}
            max={8}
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
          label={<Must>{t('listings.yourPhoneNumber')}</Must>}
          name="phone"
          mark="call"
          type="tel"
          autoComplete="tel"
          required
          maxLength={20}
          hint={phoneHint}
          defaultValue={listing?.phone}
          error={errors.phone}
        />
      </StepCard>
    </>
  );
}
