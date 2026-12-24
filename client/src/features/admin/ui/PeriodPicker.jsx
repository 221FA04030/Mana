import { useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { Field, Select } from '../../../components/Field.jsx';
import { todayInTenali } from '../../../lib/tenaliTime.js';
import { t, words } from '../../../i18n/t.js';

export const RANGES = words({
  today: 'common.today',
  '7d': 'admin.last7Days',
  '30d': 'admin.last30Days',
  '90d': 'admin.last90Days',
  custom: 'admin.chooseDays',
});
const VERSUS = words({
  today: 'admin.vsYesterday',
  '7d': 'admin.vs7DaysBefore',
  '30d': 'admin.vs30DaysBefore',
  '90d': 'admin.vs90DaysBefore',
  custom: 'admin.vsTheSameTimeBefore',
});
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
          label={t('common.show')}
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
          <Field
            label={t('common.from2')}
            name="from"
            type="date"
            max={todayInTenali()}
            defaultValue={values.from}
          />
          <Field label={t('admin.to')} name="to" type="date" max={todayInTenali()} defaultValue={values.to} />
          <Button type="submit" variant="soft" size="lg">
            {t('common.show')}
          </Button>
        </form>
      )}
    </div>
  );
}
