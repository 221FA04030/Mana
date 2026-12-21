import { PromotionCard } from '../../offers/PromotionCard.jsx';
import { Empty, Loading, Rail, Section } from './Section.jsx';

export const Offers = ({ offers }) => (
  <Section id="sec-offers" title="Offers around you" more={{ to: '/offers', label: 'All offers' }}>
    {!offers && <Loading className="h-40" />}
    {offers?.length === 0 && (
      <Empty to="/offers/new" action="Promote your business">
        No offers right now.
      </Empty>
    )}
    {offers?.length > 0 && (
      <Rail>
        {offers.map((offer) => (
          <li key={offer.id} className="w-[17.5rem] shrink-0 snap-start lg:w-auto lg:max-w-sm lg:flex-1">
            <PromotionCard item={offer} />
          </li>
        ))}
      </Rail>
    )}
  </Section>
);
