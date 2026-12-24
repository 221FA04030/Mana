import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Dialog } from '../../../components/Dialog.jsx';
import { Field, FormError, Select, TextArea } from '../../../components/Field.jsx';
import { PageHeading } from '../../../components/Heading.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { usePageTitle } from '../../../lib/usePageTitle.js';
import { formatNumber, STATUS } from '../words.js';
import { t } from '../../../i18n/t.js';

export { Loaded, Panel } from '../../../components/Panel.jsx';

/** A page's title, one line about it, and what can be done here. */
export function AdminHead({ title, about, children }) {
  usePageTitle(t('admin.titleAdmin', { title }));
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <PageHeading>{title}</PageHeading>
        {about && <p className="mt-0.5 text-body text-ink-muted">{about}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function StatusBadge({ status, isEnded, words = STATUS }) {
  const [label, tone] = words[isEnded ? 'ended' : status] ?? [status, 'gray'];
  return <Badge tone={tone}>{label}</Badge>;
}

const DIRECTIONS = {
  up: ['trending_up', 'text-brand-green-dark'],
  down: ['trending_down', 'text-coral-deep'],
  flat: ['trending_flat', 'text-ink-muted'],
};

/** How a number compares with the one before. From zero there is no percentage to give, so it says how many. */
function Change({ now, before, versus }) {
  const way = now > before ? 'up' : now < before ? 'down' : 'flat';
  const [icon, colour] = DIRECTIONS[way];
  const percent = before > 0 ? Math.round(((now - before) / before) * 100) : null;
  const amount =
    way === 'flat'
      ? t('admin.noChange')
      : percent === null
        ? `+${formatNumber(now)}`
        : `${Math.abs(percent)}%`;
  return (
    <span className="flex flex-wrap items-center gap-x-1 text-small text-ink-muted">
      <span className={`inline-flex items-center gap-0.5 font-bold ${colour}`}>
        <Icon name={icon} size={16} />
        {way === 'down' && <span className="sr-only">{t('admin.down')} </span>}
        {way === 'up' && percent !== null && <span className="sr-only">{t('admin.up')} </span>}
        {amount}
      </span>
      {versus}
    </span>
  );
}

/** One number, what it is, how it changed, and the page behind it. */
export function MetricCard({ label, icon, value, change, note, to }) {
  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="text-small leading-tight font-semibold text-ink-muted">{label}</span>
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-tile-green text-brand-green">
          <Icon name={icon} size={18} />
        </span>
      </span>
      <span className="text-figure leading-none font-extrabold">{formatNumber(value)}</span>
      <span className="mt-auto flex min-h-4 flex-col gap-0.5">
        {change && <Change {...change} />}
        {note && <span className="text-small text-ink-muted">{note}</span>}
      </span>
    </>
  );
  const look = `flex h-full flex-col gap-2 p-3 ${cardClass}`;
  return to ? (
    <Link to={to} className={`${look} hover:border-border-strong`}>
      {content}
    </Link>
  ) : (
    <div className={look}>{content}</div>
  );
}

/** Which page of a table this is, and the way to the others. */
export function Pager({ meta, onPage }) {
  const { page, hasMore, total } = meta;
  if (page === 1 && !hasMore) {
    return total > 0 ? (
      <p className="text-small text-ink-muted">{t('admin.totalInAll', { total: formatNumber(total) })}</p>
    ) : null;
  }
  return (
    <nav aria-label={t('admin.pages')} className="flex items-center justify-between gap-2">
      <p className="text-small text-ink-muted">
        {t('admin.pagePageTotal', {
          page,
          total: total !== undefined && ' ' + t('admin.totalInAll2', { total: formatNumber(total) }),
        })}
      </p>
      <span className="flex gap-2">
        <Button variant="quiet" disabled={page === 1} onClick={() => onPage(page - 1)}>
          {t('admin.previous')}
        </Button>
        <Button variant="quiet" disabled={!hasMore} onClick={() => onPage(page + 1)}>
          {t('admin.next')}
        </Button>
      </span>
    </nav>
  );
}

/**
 * The row of filters above a list. `fields` are { name, label, options } for a choice, or { name, label, type }
 * for a box. Choices apply at once; words apply with Enter or the button.
 */
export function FilterBar({ values, onChange, searchLabel, fields = [] }) {
  const isOn = Object.keys(values).some((name) => name !== 'page');
  function onSubmit(event) {
    event.preventDefault();
    onChange({ q: new FormData(event.currentTarget).get('q').trim() });
  }
  return (
    <div className="grid grid-cols-2 items-end gap-3 md:flex md:flex-wrap">
      {searchLabel && (
        <form
          key={values.q ?? ''}
          role="search"
          aria-label={searchLabel}
          onSubmit={onSubmit}
          className="col-span-2 flex items-end gap-2 md:w-80"
        >
          <span className="min-w-0 flex-1">
            <Field label={searchLabel} name="q" type="search" maxLength={80} defaultValue={values.q} />
          </span>
          <Button type="submit" variant="soft" size="lg">
            {t('common.search')}
          </Button>
        </form>
      )}
      {fields.map(({ name, options, ...field }) => {
        const shared = {
          ...field,
          value: values[name] ?? '',
          onChange: (event) => onChange({ [name]: event.target.value }),
        };
        return (
          <span key={name} className="min-w-0 md:w-40">
            {options ? <Select options={options} {...shared} /> : <Field {...shared} />}
          </span>
        );
      })}
      {isOn && (
        <Button
          variant="text"
          size="lg"
          onClick={() => onChange(Object.fromEntries(Object.keys(values).map((name) => [name, undefined])))}
        >
          {t('admin.clear')}
        </Button>
      )}
    </div>
  );
}

/**
 * Asks before something with consequences. `reason` adds a box for why ({ label, isRequired }); `typed` asks for
 * a word to be typed exactly. `onConfirm({ reason, typed })` runs the change, which is `action`.
 */
export function ConfirmDialog({
  title,
  children,
  confirm,
  isDanger,
  reason,
  typed,
  action,
  onConfirm,
  onClose,
}) {
  const [words, setWords] = useState('');
  const errors = action.error?.fields ?? {};
  function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onConfirm({
      reason: form.get(t('admin.reason2'))?.trim() || undefined,
      typed: form.get('typed') ?? undefined,
    });
  }
  return (
    <Dialog title={title} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 text-body text-ink-muted">{children}</div>
        {reason && (
          <TextArea
            label={reason.label}
            name="reason"
            rows={3}
            maxLength={300}
            autoFocus
            error={errors.reason ?? errors.note}
          />
        )}
        {typed && (
          <Field
            label={t('admin.typeTypedToConfirm', { typed })}
            name="typed"
            autoComplete="off"
            value={words}
            onChange={(event) => setWords(event.target.value)}
            error={errors.email}
          />
        )}
        <FormError error={action.error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant={isDanger ? 'danger' : 'primary'}
            isBusy={action.isPending}
            disabled={Boolean(typed) && words.trim().toLowerCase() !== typed.toLowerCase()}
          >
            {confirm}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Lines of what happened: decisions about an item, or what was done to an account. */
export const Timeline = ({ items, empty }) =>
  items.length ? (
    <ol className="flex flex-col gap-3">
      {items.map(({ id, title, note, when }) => (
        <li key={id} className="flex gap-2.5 text-body">
          <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-green" />
          <span className="min-w-0">
            <span className="block font-semibold break-words">{title}</span>
            {note && <span className="block break-words">{note}</span>}
            <span className="block text-small text-ink-muted">{when}</span>
          </span>
        </li>
      ))}
    </ol>
  ) : (
    <p className="text-small text-ink-muted">{empty}</p>
  );
