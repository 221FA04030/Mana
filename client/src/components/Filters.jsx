import { useState } from 'react';
import { ALL_TENALI, LOCALITIES } from '../config/localities.js';
import { withFilter } from '../lib/useFilters.js';
import { Button } from './Button.jsx';
import { Dialog } from './Dialog.jsx';
import { Field, inputClass, Select } from './Field.jsx';
import { SectionHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';

const LOCALITY_OPTIONS = {
  '': ALL_TENALI,
  ...Object.fromEntries(LOCALITIES.filter((name) => name !== ALL_TENALI).map((name) => [name, name])),
};

function FilterForm({ filters, values, hasPrices, onApply }) {
  function onSubmit(event) {
    event.preventDefault();
    const chosen = [...new FormData(event.currentTarget)].map(([name, value]) => [name, value.trim()]);
    // What this form does not ask about (the words, the order) stays as it is.
    onApply(chosen.reduce((all, [name, value]) => withFilter(all, name, value), values));
  }
  const amount = (name, label) => (
    <Field
      label={label}
      name={name}
      type="number"
      inputMode="numeric"
      min={0}
      step={1}
      defaultValue={values[name]}
    />
  );
  return (
    <form onSubmit={onSubmit} className="grid grid-cols-2 gap-3">
      <Select
        name="locality"
        label="Locality"
        options={LOCALITY_OPTIONS}
        defaultValue={values.locality ?? ''}
      />
      {filters.map(({ name, label, options }) => (
        <Select
          key={name}
          name={name}
          label={label}
          options={{ '': 'Any', ...options }}
          defaultValue={values[name] ?? ''}
        />
      ))}
      {hasPrices && (
        <div className="col-span-full grid grid-cols-2 gap-3">
          {amount('minPrice', 'From ₹')}
          {amount('maxPrice', 'Up to ₹')}
        </div>
      )}
      <div className="col-span-full mt-1 grid grid-cols-2 gap-2">
        <Button onClick={() => onApply(withFilter({}, 'q', values.q))} variant="quiet" size="lg">
          Clear filters
        </Button>
        <Button type="submit" size="lg">
          Show results
        </Button>
      </div>
    </form>
  );
}

/** What a chosen filter is called on its chip: "Kothapet", "Up to ₹500", "Honda". */
const nameOf = ({ filters }, name, value) => {
  if (name === 'minPrice') return `From ₹${value}`;
  if (name === 'maxPrice') return `Up to ₹${value}`;
  return filters.find((filter) => filter.name === name)?.options[value] ?? value;
};

/**
 * Search within one list, and its other filters in a dialog. What is chosen shows below, each part with its own
 * way off. `values` come from the address, so a filtered list can be shared and Back undoes a filter. `hidden`
 * names what the page shows as chips or an order of its own. With an `action`, a page's
 * main button stands beside the search and the filters open from inside the box. `isRound` gives the search box round ends;
 * `hasSmallHint` fits a longer placeholder in it on phones.
 */
export function Filters({
  noun,
  filters = [],
  values,
  onApply,
  hasPrices = false,
  isWordsOnly = false,
  hidden = [],
  placeholder = `Search ${noun}`,
  isSheet = false,
  isRound = false,
  hasSmallHint = false,
  action,
}) {
  const [isOpen, setOpen] = useState(false);
  const { q, ...rest } = values;
  const chosen = Object.entries(rest).filter(([name]) => ![...hidden, 'sort'].includes(name));
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex gap-2">
        <form
          role="search"
          aria-label={`Search ${noun}`}
          className="relative min-w-0 flex-1"
          onSubmit={(event) => {
            event.preventDefault();
            const words = new FormData(event.currentTarget).get('q').trim();
            onApply(withFilter(values, 'q', words));
          }}
        >
          <Icon
            name="search"
            size={20}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-brand-green"
          />
          <input
            key={q}
            name="q"
            type="search"
            enterKeyHint="search"
            maxLength={80}
            defaultValue={q}
            aria-label={`Search ${noun}`}
            placeholder={placeholder}
            className={`${isRound ? inputClass.replace('rounded-control', 'rounded-full') : inputClass} ${hasSmallHint ? 'pl-10' : 'pl-11'} ${action && !isWordsOnly ? (hasSmallHint ? 'pr-9' : 'pr-11') : ''} text-ellipsis shadow-card placeholder:text-ink-muted ${hasSmallHint ? 'placeholder:text-caption placeholder:tracking-tight sm:placeholder:text-reading' : ''}`}
          />
          {action && !isWordsOnly && (
            <button
              type="button"
              aria-label="Filters"
              aria-haspopup="dialog"
              onClick={() => setOpen(true)}
              className={`absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-full ${chosen.length ? 'text-brand-green' : 'text-ink-muted hover:text-brand-green'}`}
            >
              <Icon name="tune" size={20} />
            </button>
          )}
        </form>
        {action}
        {!isWordsOnly && !action && (
          <Button
            onClick={() => setOpen(true)}
            aria-haspopup="dialog"
            variant="quiet"
            size="lg"
            className="shrink-0 shadow-card"
          >
            <Icon name="tune" size={18} className="text-brand-green" />
            Filters
            {chosen.length > 0 && <span className="tabular-nums">({chosen.length})</span>}
          </Button>
        )}
      </div>
      {(q || chosen.length > 0) && (
        <ul aria-label="Chosen filters" className="flex flex-wrap gap-2">
          {[...(q ? [['q', q]] : []), ...chosen].map(([name, value]) => (
            <li key={name} className="min-w-0">
              <button
                type="button"
                onClick={() => onApply(withFilter(values, name, ''))}
                className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-full bg-tile-green pr-2 pl-3 text-small font-bold text-brand-green-dark hover:bg-mint-hero"
              >
                <span className="sr-only">Remove </span>
                <span className="truncate">
                  {name === 'q' ? `“${value}”` : nameOf({ filters }, name, value)}
                </span>
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {isOpen && (
        <Dialog title="Filters" onClose={() => setOpen(false)} isSheet={isSheet}>
          <FilterForm
            filters={filters}
            values={values}
            hasPrices={hasPrices}
            onApply={(next) => {
              setOpen(false);
              onApply(next);
            }}
          />
        </Dialog>
      )}
    </div>
  );
}

export const PRICE_SORTS = {
  '': 'Newest first',
  price_low: 'Price: low to high',
  price_high: 'Price: high to low',
};

/** The main list's heading, with the order it is in where there is a choice. `isRound` is the outlined pill. */
export function ListHead({ title, sorts, values, onApply, isRound = false }) {
  return (
    <div className="flex min-h-control items-center justify-between gap-3">
      <SectionHeading>{title}</SectionHeading>
      {sorts && (
        <span className={`relative ${isRound ? 'shrink-0' : 'max-w-1/2'}`}>
          <select
            aria-label="Order"
            value={values.sort ?? ''}
            onChange={(event) => onApply(withFilter(values, 'sort', event.target.value))}
            className={`h-control max-w-full border bg-surface font-semibold text-ink ${isRound ? 'appearance-none rounded-full border-brand-green pr-9 pl-4 text-small' : 'rounded-control border-border px-3 text-body'}`}
          >
            {Object.entries(sorts).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {isRound && (
            <Icon
              name="keyboard_arrow_down"
              size={18}
              className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
            />
          )}
        </span>
      )}
    </div>
  );
}
