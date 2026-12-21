import { inputClass } from './Field.jsx';
import { quietButton } from './PagedList.jsx';
import { pillButton } from './StateCard.jsx';
import { ALL_TENALI, LOCALITIES } from '../config/localities.js';

const SORTS = { '': 'Newest first', price_low: 'Price: low to high', price_high: 'Price: high to low' };
const LOCALITY_OPTIONS = {
  '': ALL_TENALI,
  ...Object.fromEntries(LOCALITIES.filter((name) => name !== ALL_TENALI).map((name) => [name, name])),
};
const labelClass = 'flex min-w-0 flex-col gap-1 text-[12px] font-bold';
const boxClass = `${inputClass} font-normal`;

function Pick({ name, label, options, value }) {
  return (
    <label className={labelClass}>
      {label}
      <select name={name} defaultValue={value ?? ''} className={boxClass}>
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function Amount({ name, label, value }) {
  return (
    <label className={labelClass}>
      {label}
      <input
        name={name}
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        defaultValue={value}
        className={boxClass}
      />
    </label>
  );
}

/** `values` come from the address, so a filtered list can be shared and Back undoes a filter. */
export function Filters({ type, values, onApply, hasPrices = true }) {
  const isActive = Object.keys(values).length > 0;
  function onSubmit(event) {
    event.preventDefault();
    const chosen = [...new FormData(event.currentTarget)].map(([name, value]) => [name, value.trim()]);
    onApply(Object.fromEntries(chosen.filter(([, value]) => value)));
  }
  return (
    <details open={isActive || undefined} className="rounded-2xl border border-border">
      <summary className="cursor-pointer rounded-2xl px-4 py-3 text-[13px] font-bold">
        Search and filter{isActive && ' (on)'}
      </summary>
      <form
        key={JSON.stringify(values)}
        onSubmit={onSubmit}
        className="grid grid-cols-2 gap-3 px-4 pb-4 md:grid-cols-3"
      >
        <label className={`${labelClass} col-span-full`}>
          Words
          <input name="q" type="search" maxLength={80} defaultValue={values.q} className={boxClass} />
        </label>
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
          <button type="submit" className={pillButton}>
            Show results
          </button>
          {isActive && (
            <button type="button" onClick={() => onApply({})} className={quietButton}>
              Clear
            </button>
          )}
        </div>
      </form>
    </details>
  );
}
