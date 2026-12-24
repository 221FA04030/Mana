import { useNavigate } from 'react-router-dom';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { apiSend } from '../../lib/api.js';
import { savedOrWaiting } from '../../lib/toast.js';
import { useAction } from '../auth/useAuth.js';
import { afterSaving } from '../submissions/submission.js';

/** Form boxes hold text; an empty number box means "not given", never zero. */
const READ = {
  number: (value) => (value === '' ? undefined : Number(value)),
  boolean: (value) => value === 'true',
  text: (value) => value || undefined, // "Choose" means nothing was said
};

function toBody(form, typeKey, photos) {
  const { price, ...raw } = Object.fromEntries(new FormData(form));
  const extras = LISTING_TYPES[typeKey].fields.map(({ name, kind = 'text' }) => [
    name,
    READ[kind](raw[name]),
  ]);
  return {
    ...raw,
    ...Object.fromEntries(extras),
    type: typeKey,
    price: READ.number(price),
    photoIds: photos.map((photo) => photo.id),
  };
}

/** Adds a listing from its form, or changes the given one, then opens what comes next. */
export function useSaveListing(typeKey, listing) {
  const navigate = useNavigate();
  const save = useAction(
    (body) =>
      listing ? apiSend('PUT', `/listings/${listing.id}`, body) : apiSend('POST', '/listings', body),
    {
      refresh: [['listings'], ['listing'], ['home'], ['search'], ['saved']],
      done: savedOrWaiting(
        'listing',
        listing
          ? 'Listing updated successfully!'
          : ['success', 'Listing published successfully!', 'It is now visible to everyone in Tenali.'],
      ),
    },
  );
  const send = (form, photos, onError) =>
    save.mutate(toBody(form, typeKey, photos), {
      onError,
      onSuccess: ({ data }) => {
        const [to, state] = afterSaving('listing', data, !listing);
        navigate(to, { replace: true, state });
      },
    });
  return { save, send };
}
