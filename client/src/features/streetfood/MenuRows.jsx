import { useRef, useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { MOST_ITEMS } from '../../config/streetFood.js';
import { t } from '../../i18n/t.js';

/** What the rows say: a row with nothing in it is not on the menu. */
export function readMenu(form) {
  const data = new FormData(form);
  const prices = data.getAll('itemPrice');
  return data
    .getAll('itemName')
    .map((name, i) => ({ name: name.trim(), price: prices[i].trim() }))
    .filter(({ name, price }) => name || price)
    .map(({ name, price }) => ({ name, price: price === '' ? undefined : Number(price) }));
}

/** The menu, a row for each food item with its price. Rows are added and taken away one by one. */
export function MenuRows({ items = [], errors }) {
  const lastKey = useRef(items.length || 1);
  const [rows, setRows] = useState(() =>
    (items.length ? items : [{}]).map((item, key) => ({ key, ...item })),
  );
  const add = () => {
    lastKey.current += 1;
    setRows([...rows, { key: lastKey.current }]);
  };
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 text-body font-bold">
        {t('streetfood.foodItemsAndPrices')}{' '}
        <span className="font-normal text-ink-muted">{t('common.optional')}</span>
      </legend>
      {rows.map(({ key, name, price }, i) => (
        <div key={key} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field
              label={t('streetfood.foodItemNumber', { number: i + 1 })}
              name="itemName"
              maxLength={80}
              defaultValue={name}
            />
          </div>
          <div className="w-24 shrink-0">
            <Field
              label={t('streetfood.priceInRupees')}
              name="itemPrice"
              type="number"
              inputMode="numeric"
              min={1}
              defaultValue={price ?? undefined}
            />
          </div>
          <button
            type="button"
            aria-label={t('streetfood.removeFoodItemNumber', { number: i + 1 })}
            onClick={() => setRows(rows.filter((row) => row.key !== key))}
            className="inline-flex h-control w-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-soft"
          >
            <Icon name="close" size={20} />
          </button>
        </div>
      ))}
      {errors.itemName && (
        <p role="alert" className="text-small font-semibold text-coral-red">
          {errors.itemName}
        </p>
      )}
      {rows.length < MOST_ITEMS && (
        <Button variant="soft" onClick={add} className="self-start">
          <Icon name="add" size={18} />
          {t('streetfood.addFoodItem')}
        </Button>
      )}
    </fieldset>
  );
}
