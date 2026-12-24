import { Wizard } from '../../components/Wizard.jsx';
import { problemsIn } from './listingSteps.js';
import { useSaveListing } from './useSaveListing.js';
import { t } from '../../i18n/t.js';

/** Adds a listing step by step, or edits the given one. `steps` are from listingSteps.js and `parts` draws each. */
export function StepForm({ typeKey, listing, user, steps, parts, submit, ...head }) {
  const { save, send } = useSaveListing(typeKey, listing);
  const drawn = steps.map((step, i) => {
    const Part = parts[i];
    return {
      ...step,
      draw: (shared) => <Part typeKey={typeKey} listing={listing} user={user} {...shared} />,
    };
  });
  return (
    <Wizard
      {...head}
      steps={drawn}
      isNew={!listing}
      savedPhotos={listing?.photos}
      save={save}
      send={send}
      check={problemsIn}
      submit={listing ? t('common.saveChanges') : submit}
    />
  );
}
