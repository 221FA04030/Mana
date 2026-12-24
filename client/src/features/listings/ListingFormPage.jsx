import { useQuery } from '@tanstack/react-query';
import { useParams, useSearchParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { TypeChoice } from '../../components/TypeChoice.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { apiGet } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { HomeForm } from './HomeForm.jsx';
import { ItemForm } from './ItemForm.jsx';
import { RentalForm } from './RentalForm.jsx';
import { t } from '../../i18n/t.js';

const FORMS = { product: ItemForm, bike: RentalForm, car: RentalForm, house: HomeForm };
function AnyForm(props) {
  const TypeForm = FORMS[props.typeKey];
  return <TypeForm {...props} />;
}

const { product, house } = LISTING_TYPES;
const CHOICES = {
  product,
  rental: {
    get action() {
      return t('listings.rentOutABikeOr');
    },
    icon: 'car_rental',
    tile: 'green',
    to: '/rentals/new',
  },
  house,
};

export function NewListingPage() {
  const [params] = useSearchParams();
  const typeKey = params.get('type') ?? '';
  const type = Object.hasOwn(LISTING_TYPES, typeKey) ? LISTING_TYPES[typeKey] : null;
  return (
    <SignedIn
      title={type?.action ?? t('listings.whatWouldYouLikeTo')}
      icon={type?.icon ?? 'sell'}
      reason={t('listings.signInToAddYour')}
      about={type ? undefined : t('common.chooseWhatFitsBest')}
      hasOwnTop={Boolean(type)}
    >
      {(user) =>
        type ? (
          <AnyForm key={typeKey} typeKey={typeKey} user={user} />
        ) : (
          <TypeChoice types={CHOICES} base="/listings/new" />
        )
      }
    </SignedIn>
  );
}

function EditForm({ id, user }) {
  const listing = useQuery({
    queryKey: ['listing', id],
    queryFn: async ({ signal }) => (await apiGet(`/listings/${id}`, { signal })).data,
  });
  return (
    <DetailState
      query={listing}
      icon="sell"
      missing={t('listings.thisListingIsNoLonger')}
      back={{ to: '/activity', label: t('listings.yourListings') }}
    >
      {(data) =>
        data.isMine || (user.role === 'admin' && data.review) ? (
          <AnyForm key={data.id} typeKey={data.type} listing={data} user={user} />
        ) : (
          <StateCard icon="sell" title={t('listings.onlyItsOwnerCanEdit')} />
        )
      }
    </DetailState>
  );
}

export function EditListingPage() {
  const { id } = useParams();
  return (
    <SignedIn title={t('listings.editListing')} icon="sell" reason={t('listings.signInToEditYour')}>
      {(user) => <EditForm id={id} user={user} />}
    </SignedIn>
  );
}
