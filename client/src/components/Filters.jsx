import { ALL_TENALI, LOCALITIES } from '../config/localities.js';
import { Button } from './Button.jsx';
import { Field, Select } from './Field.jsx';

const SORTS = { '': 'Newest first', price_low: 'Price: low to high', price_high: 'Price: high to low' };
const LOCALITY_OPTIONS = {
  '': ALL_TENALI,
  ...Object.fromEntries(LOCALITIES.filter((name) => name !== ALL_TENALI).map((name) => [name, name])),
};

function Pick({ value, ...pick }) {
  return <Select defaultValue={value ?? ''} {...pick} />;
}

const Amount = ({ value, ...amount }) => (
  <Field type="number" inputMode="numeric" min={0} step={1} defaultValue={value} {...amount} />
);

/** `values` come from the address, so a filtered list can be shared and Back undoes a filter. */
export function Filters({ type, values, onApply, hasPrices = true }) {
  const isActive = Object.keys(values).length > 0;
  function onSubmit(event) {
    event.preventDefault();
    const chosen = [...new FormData(event.currentTarget)].map(([name, value]) => [name, value.trim()]);
    onApply(Object.fromEntries(chosen.filter(([, value]) => value)));
  }
  return (
    <details open={isActive || undefined} className="rounded-card border border-border">
      <summary className="cursor-pointer rounded-card px-4 py-3 text-body font-bold">
        Search and filter{isActive && ' (on)'}
      </summary>
      <form
        key={JSON.stringify(values)}
        onSubmit={onSubmit}
        className="grid grid-cols-2 gap-3 px-4 pb-4 md:grid-cols-3"
      >
        <div className="col-span-full">
          <Field label="Words" name="q" type="search" maxLength={80} defaultValue={values.q} />
        </div>
        <Pick name="locality" label="Locality" options={LOCALITY_OPTIONS} value={values.locality} />
        {(type.filters ?? []).map(({ name, label, options }) => (
          <Pick
            key={name}
            name={name}
            label={label}
            options={{ '': 'Any', ...options }}
            value={values[name]}
          />
        ))}
        {hasPrices && (
          <>
            <Amount name="minPrice" label="From ₹" value={values.minPrice} />
            <Amount name="maxPrice" label="Up to ₹" value={values.maxPrice} />
            <Pick name="sort" label="Order" options={SORTS} value={values.sort} />
          </>
        )}
        <div className="col-span-full flex gap-2">
          <Button type="submit">Show results</Button>
          {isActive && (
            <Button onClick={() => onApply({})} variant="quiet">
              Clear
            </Button>
          )}
        </div>
      </form>
    </details>
  );
}
