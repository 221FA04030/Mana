import { Author } from '../../components/Author.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout } from '../../components/Page.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { LeadPrice, SummaryCard } from '../../components/SummaryCard.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { formatPrice, joinParts, timeAgo } from '../../lib/format.js';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { Contact, OwnerTools } from './ListingActions.jsx';
import { StepCard } from './StepParts.jsx';

const type = LISTING_TYPES.house;
const plain = (label) => label.replace(' (optional)', '');

/** A home for rent on its own page. */
export function HomeDetails({ listing }) {
  const { isMine, details } = listing;
  const isActive = listing.status === 'active';
  const facts = type.fields.map(({ name, label, options }) => ({
    icon: type.specs[name],
    label: plain(label),
    value: options ? options[details[name]] : details[name],
  }));
  return (
    <DetailLayout media={<Gallery photos={listing.photos} name={listing.title} type={type} />}>
      {isMine && <OwnerTools listing={listing} type={type} />}
      <ModerationTools kind="listing" item={listing} isHidden={listing.status === 'hidden'} />
      <SummaryCard
        lead={
          <div>
            <LeadPrice per="/ month">{formatPrice(listing.price)}</LeadPrice>
            <p className="mt-0.5 text-small text-ink-muted">Listed: {timeAgo(listing.createdAt)}</p>
          </div>
        }
        facts={[
          ...facts,
          { icon: 'location_on', label: 'Location', value: joinParts(listing.address, listing.locality) },
        ]}
      >
        {!isMine && isActive && <Contact listing={listing} />}
        {listing.address && <ContactLinks where={[listing.address, listing.locality]} />}
      </SummaryCard>
      {listing.description && (
        <StepCard icon="description" title="About">
          <Description>{listing.description}</Description>
        </StepCard>
      )}
      <StepCard icon="person" title="Owner">
        <Author person={listing.owner} note={listing.owner.locality ?? 'See their other listings'} />
      </StepCard>
      <div className="flex flex-wrap items-center gap-2">
        {!isMine && isActive && <SaveButton kind="listing" item={listing} />}
        <ShareButton title={listing.title} path={`/listings/${listing.id}`} />
        {!isMine && isActive && <ReportButton kind="listing" targetId={listing.id} />}
      </div>
      {!isMine && (
        <Notice tone="green">
          Visit the home and meet the owner before you pay. Never send money in advance.
        </Notice>
      )}
    </DetailLayout>
  );
}
