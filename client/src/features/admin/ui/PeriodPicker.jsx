import { useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { Field, Select } from '../../../components/Field.jsx';
import { todayInTenali } from '../../../lib/tenaliTime.js';

export const RANGES = {
  today: 'Today',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  custom: 'Choose days',
};
const VERSUS = {
  today: 'vs yesterday',
  '7d': 'vs 7 days before',
  '30d': 'vs 30 days before',
  '90d': 'vs 90 days before',
  custom: 'vs the same time before',
};
export const PERIOD = ['range', 'from', 'to'];
export const versusOf = ({ range = '30d' }) => VERSUS[range];

/** The one choice of days above everything it changes. Kept in the address, like every other filter. */
export function PeriodPicker({ values, onChange }) {
  const range = values.range ?? '30d';
  const [isChoosing, setChoosing] = useState(false);
  const isCustom = isChoosing || range === 'custom';
  function onSubmit(event) {
    event.preventDefault();
    const { from, to } = Object.fromEntries(new FormData(event.currentTarget));
    if (from && to) onChange({ range: 'custom', from, to });
  }
  return (
    <div className="flex flex-wrap items-end gap-2">
      <span className="w-40">
        <Select
          label="Show"
          options={RANGES}
          value={isCustom ? 'custom' : range}
          onChange={({ target }) => {
            setChoosing(target.value === 'custom');
            if (target.value !== 'custom') onChange({ range: target.value, from: undefined, to: undefined });
          }}
        />
      </span>
      {isCustom && (
        <form
          key={`${values.from}${values.to}`}
          onSubmit={onSubmit}
          className="flex flex-wrap items-end gap-2"
        >
          <Field label="From" name="from" type="date" max={todayInTenali()} defaultValue={values.from} />
          <Field label="To" name="to" type="date" max={todayInTenali()} defaultValue={values.to} />
          <Button type="submit" variant="soft" size="lg">
            Show
          </Button>
        </form>
      )}
    </div>
  );
}
