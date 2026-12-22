import { Icon } from './Icon.jsx';

export const Rating = ({ value }) => (
  <span className="inline-flex shrink-0 items-center gap-0.5 font-bold text-ink tabular-nums">
    <Icon name="star_fill" size={13} />
    <span className="sr-only">Rated </span>
    {value.toFixed(1)}
  </span>
);
