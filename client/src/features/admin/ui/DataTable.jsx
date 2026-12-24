import { Link } from 'react-router-dom';
import { Photo } from '../../../components/Photo.jsx';
import { t } from '../../../i18n/t.js';

/** A photo with a name beside it: the first cell of most tables. `isRound` is for people. */
export const NameCell = ({ to, name, about, imageUrl, icon, isRound = false }) => (
  <span className="flex min-w-0 items-center gap-2.5">
    <Photo
      src={imageUrl}
      icon={icon}
      iconSize={18}
      tile="green"
      className={`h-10 w-10 ${isRound ? 'rounded-full' : 'rounded-control'}`}
    />
    <span className="min-w-0">
      <Link to={to} className="line-clamp-2 font-bold break-words hover:underline">
        {name}
      </Link>
      {about && <span className="block truncate text-small text-ink-muted">{about}</span>}
    </span>
  </span>
);

/**
 * A table on wide screens, and one card per row on phones and small tablets, where a table would have to scroll
 * sideways. `columns` are { label, cell(row), isMain, isNumber }: the main one becomes the card's title.
 * `actions(row)` is the last cell.
 */
export function DataTable({ label, columns, rows, keyOf = (row) => row.id, actions }) {
  const main = columns.find(({ isMain }) => isMain) ?? columns[0];
  const others = columns.filter((column) => column !== main);
  return (
    <>
      <div className="hidden overflow-x-auto rounded-card border border-border bg-surface shadow-card lg:block">
        <table aria-label={label} className="w-full text-left text-body">
          <thead className="border-b border-border bg-surface-soft text-small text-ink-muted">
            <tr>
              {columns.map(({ label: name, isNumber }) => (
                <th
                  key={name}
                  scope="col"
                  className={`px-3 py-2.5 font-semibold ${isNumber ? 'text-right' : ''}`}
                >
                  {name}
                </th>
              ))}
              {actions && (
                <th scope="col" className="px-3 py-2.5">
                  <span className="sr-only">{t('admin.actions')}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={keyOf(row)} className="transition-colors hover:bg-surface-soft">
                {columns.map(({ label: name, cell, isNumber, isMain }) => (
                  <td
                    key={name}
                    className={`px-3 py-2.5 align-middle ${isNumber ? 'text-right tabular-nums' : ''} ${isMain ? 'min-w-56' : ''}`}
                  >
                    {cell(row)}
                  </td>
                ))}
                {actions && <td className="px-3 py-2.5 text-right whitespace-nowrap">{actions(row)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul aria-label={label} className="grid gap-3 md:grid-cols-2 lg:hidden">
        {rows.map((row) => (
          <li
            key={keyOf(row)}
            className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-3 text-body shadow-card"
          >
            {main.cell(row)}
            <dl className="flex flex-col gap-1.5">
              {others.map(({ label: name, cell }) => (
                <div key={name} className="flex items-baseline justify-between gap-3">
                  <dt className="shrink-0 text-small text-ink-muted">{name}</dt>
                  <dd className="min-w-0 text-right break-words">{cell(row)}</dd>
                </div>
              ))}
            </dl>
            {actions && <div className="mt-auto flex flex-wrap gap-2">{actions(row)}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}
