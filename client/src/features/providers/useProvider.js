import { useQuery } from '@tanstack/react-query';
import { useLocation, useMatch } from 'react-router-dom';
import { KINDS } from '../review/kinds.js';
import { reviewedQuery } from '../review/useReviewed.js';

/**
 * Whether the page on screen is a service provider's, which has a top of its own. It only looks at what the page
 * itself has loaded; until then a link from a provider's card says so.
 */
export function useIsProviderPage() {
  const id = useMatch('/places/:id')?.params.id;
  const { state } = useLocation();
  const { data } = useQuery({ ...reviewedQuery(KINDS.place, id), enabled: false });
  if (!id || id === 'new') return false;
  return data ? data.type === 'service' : Boolean(state?.isProvider);
}

/** What a new, changed or deleted review can alter: the page's numbers and the order of every list. */
export const refreshAfterReview = (id) => [
  ['reviews', id],
  ['place', id],
  ['places'],
  ['search'],
  ['home'],
  ['saved'],
];

const TRADES = [
  [/electric|wiring|inverter/i, 'bolt_fill'],
  [/plumb|water|motor|bore/i, 'plumbing'],
  [/carpent|wood|furniture/i, 'carpenter'],
  [/paint/i, 'format_paint'],
  [/clean|maid|laundry|pest/i, 'cleaning_services'],
  [/salon|barber|hair|beaut|tailor/i, 'content_cut'],
  [/tutor|teach|tuition|class|coach/i, 'school'],
  [/driver|transport|mover|packer|deliver/i, 'local_shipping'],
  [/photo|video/i, 'photo_camera'],
];

/** People name their own trade, so its picture is found from the words; anything else gets the toolbox. */
export const tradeIcon = (trade) => TRADES.find(([words]) => words.test(trade))?.[1] ?? 'handyman';
