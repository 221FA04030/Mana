import { useEffect, useId, useRef, useState } from 'react';
import { EmptyNote } from '../../../components/EmptyNote.jsx';
import { formatNumber } from '../words.js';
import { t } from '../../../i18n/t.js';
import { inLanguage } from '../../../lib/locale.js';

const HEIGHT = 208; // --spacing-chart
const PAD = { top: 12, right: 12, bottom: 24, left: 40 };
/** In this order, always: a series keeps its colour whatever else is shown. */
const TONES = [
  { stroke: 'stroke-chart-1', fill: 'fill-chart-1', swatch: 'bg-chart-1' },
  { stroke: 'stroke-chart-2', fill: 'fill-chart-2', swatch: 'bg-chart-2' },
  { stroke: 'stroke-chart-3', fill: 'fill-chart-3', swatch: 'bg-chart-3' },
];

const dayName = inLanguage(Intl.DateTimeFormat, 'en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const monthName = inLanguage(Intl.DateTimeFormat, 'en-GB', {
  timeZone: 'UTC',
  month: 'short',
  year: 'numeric',
});
/** "2026-12-22" -> "22 Dec"; "2026-12" -> "Dec 2026". */
const labelOf = (label) =>
  label.length === 7 ? monthName(new Date(`${label}-01`)) : dayName(new Date(label));

/** The box's width, followed as it changes, so text and lines keep their size on every screen. */
function useWidth() {
  const box = useRef(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    if (!window.ResizeObserver) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(entry.contentRect.width, 200)));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return [box, width];
}

/** A round top for the scale, and whole steps up to it: there is no half a person. */
function scaleFor(values) {
  const most = Math.max(...values, 1);
  const rough = most / 4;
  const power = 10 ** Math.floor(Math.log10(Math.max(rough, 1)));
  const step = Math.max(
    1,
    [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough),
  );
  const top = Math.ceil(most / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}

/** Lines break where nothing is known, instead of dropping to zero. */
function pathOf(values, x, y) {
  let isDrawing = false;
  return values
    .map((value, i) => {
      if (value === null) {
        isDrawing = false;
        return '';
      }
      const command = `${isDrawing ? 'L' : 'M'}${x(i)},${y(value)}`;
      isDrawing = true;
      return command;
    })
    .join('');
}

const Legend = ({ series }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-small text-ink-muted">
    {series.map(({ name }, i) => (
      <li key={name} className="flex items-center gap-1.5">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${TONES[i].swatch}`} />
        {name}
      </li>
    ))}
  </ul>
);

const AsTable = ({ labels, series }) => (
  <details className="text-small">
    <summary className="cursor-pointer font-semibold text-ink-muted">{t('admin.showTheNumbers')}</summary>
    <div className="mt-2 max-h-60 overflow-auto rounded-control border border-border">
      <table className="w-full text-left">
        <thead className="bg-surface-soft">
          <tr>
            <th scope="col" className="px-3 py-1.5">
              {t('admin.day')}
            </th>
            {series.map(({ name }) => (
              <th key={name} scope="col" className="px-3 py-1.5 text-right">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {labels.map((label, i) => (
            <tr key={label}>
              <td className="px-3 py-1.5">{labelOf(label)}</td>
              {series.map(({ name, values }) => (
                <td key={name} className="px-3 py-1.5 text-right tabular-nums">
                  {formatNumber(values[i])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </details>
);

/** What the pointer or the arrow keys are on. It stays inside the chart at both ends. */
function Tooltip({ x, width, label, series, index }) {
  const isRight = x > width / 2;
  return (
    <div
      style={isRight ? { right: width - x + 10 } : { left: x + 10 }}
      className="pointer-events-none absolute top-2 z-10 rounded-control border border-border bg-surface px-2.5 py-1.5 text-small shadow-float"
    >
      <p className="font-bold">{labelOf(label)}</p>
      {series.map(({ name, values }, i) => (
        <p key={name} className="flex items-center gap-1.5 whitespace-nowrap">
          <span aria-hidden="true" className={`h-2 w-2 rounded-full ${TONES[i].swatch}`} />
          {name}:{' '}
          <span className="font-bold">
            {values[index] === null ? t('admin.notCounted') : formatNumber(values[index])}
          </span>
        </p>
      ))}
    </div>
  );
}

/**
 * Numbers over time: `series` is up to three { name, values }, with null where nothing is known. Lines for days;
 * `isBars` for a few whole periods, such as months. Follow it with the pointer, a finger or the arrow keys.
 */
export function TimeChart({ title, labels, series, isBars = false }) {
  const [box, width] = useWidth();
  const [index, setIndex] = useState(null);
  const id = useId();
  const all = series.flatMap(({ values }) => values).filter((value) => value !== null);
  if (!all.length) return <EmptyNote>{t('admin.nothingWasCountedInThis')}</EmptyNote>;

  const { top, ticks } = scaleFor(all);
  const inner = { width: width - PAD.left - PAD.right, height: HEIGHT - PAD.top - PAD.bottom };
  const drawBars = isBars || labels.length === 1;
  const slot = inner.width / labels.length;
  const step = labels.length > 1 ? inner.width / (labels.length - 1) : 0;
  const x = (i) => PAD.left + (drawBars ? slot * (i + 0.5) : step * i);
  const y = (value) => PAD.top + inner.height * (1 - value / top);
  const barWidth = Math.min(24, (slot * 0.7) / series.length);
  const every = Math.ceil(labels.length / Math.max(2, Math.floor(inner.width / 64)));
  const nearest = (event) => {
    const at = event.clientX - box.current.getBoundingClientRect().left - PAD.left;
    const i = drawBars ? Math.floor(at / slot) : Math.round(at / step);
    return Math.min(labels.length - 1, Math.max(0, i));
  };
  function onKeyDown(event) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    setIndex((now) =>
      Math.min(labels.length - 1, Math.max(0, (now ?? labels.length - 1) + (now === null ? 0 : move))),
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {series.length > 1 && <Legend series={series} />}
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label={t('admin.chartKeys', { title })}
        aria-describedby={`${id}-now`}
        onPointerMove={(event) => setIndex(nearest(event))}
        onPointerDown={(event) => setIndex(nearest(event))}
        onPointerLeave={() => setIndex(null)}
        onBlur={() => setIndex(null)}
        onKeyDown={onKeyDown}
        className="relative h-chart touch-pan-y rounded-control"
      >
        <svg aria-hidden="true" width={width} height={HEIGHT} className="absolute inset-0 max-w-full">
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                className="stroke-border"
              />
              <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" className="fill-ink-muted text-caption">
                {formatNumber(tick)}
              </text>
            </g>
          ))}
          {labels.map(
            (label, i) =>
              i % every === 0 && (
                <text
                  key={label}
                  x={x(i)}
                  y={HEIGHT - 6}
                  textAnchor={
                    !drawBars && i === 0 ? 'start' : !drawBars && i === labels.length - 1 ? 'end' : 'middle'
                  }
                  className="fill-ink-muted text-caption"
                >
                  {labelOf(label)}
                </text>
              ),
          )}
          {index !== null && !drawBars && (
            <line
              x1={x(index)}
              x2={x(index)}
              y1={PAD.top}
              y2={PAD.top + inner.height}
              className="stroke-border-strong"
            />
          )}
          {series.map(({ name, values }, s) =>
            drawBars ? (
              values.map((value, i) => {
                if (!value) return null;
                const height = Math.max(PAD.top + inner.height - y(value), 2);
                const left =
                  x(i) - (barWidth * series.length + 2 * (series.length - 1)) / 2 + s * (barWidth + 2);
                const r = Math.min(4, height);
                return (
                  <path
                    key={labels[i]}
                    d={`M${left},${y(value) + height}v${-(height - r)}q0,${-r} ${r},${-r}h${barWidth - 2 * r}q${r},0 ${r},${r}v${height - r}z`}
                    className={`${TONES[s].fill} ${index !== null && index !== i ? 'opacity-50' : ''}`}
                  />
                );
              })
            ) : (
              <g key={name}>
                <path
                  d={pathOf(values, x, y)}
                  fill="none"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={TONES[s].stroke}
                />
                {/* A day with no known neighbour would draw no line at all, so it gets a dot. */}
                {values.map((value, i) => {
                  const isAlone =
                    value !== null && (values[i - 1] ?? null) === null && (values[i + 1] ?? null) === null;
                  return isAlone || (i === index && value !== null) ? (
                    <circle
                      key={labels[i]}
                      cx={x(i)}
                      cy={y(value)}
                      r={4}
                      strokeWidth={2}
                      className={`${TONES[s].fill} stroke-surface`}
                    />
                  ) : null;
                })}
              </g>
            ),
          )}
        </svg>
        {index !== null && (
          <Tooltip x={x(index)} width={width} label={labels[index]} series={series} index={index} />
        )}
        <p id={`${id}-now`} aria-live="polite" className="sr-only">
          {index !== null &&
            `${labelOf(labels[index])}: ${series.map(({ name, values }) => `${name} ${values[index] ?? t('admin.notCounted')}`).join(', ')}`}
        </p>
      </div>
      <AsTable labels={labels} series={series} />
    </div>
  );
}

/** Things ranked by a number, longest bar first. `items` are { key, name, count, content }. */
export function BarList({ items, empty, unit }) {
  const shown = items.filter(({ count }) => count > 0);
  if (!shown.length) return <EmptyNote>{empty}</EmptyNote>;
  const most = Math.max(...shown.map(({ count }) => count));
  return (
    <ol className="flex flex-col gap-2.5">
      {shown.map(({ key, name, count, content }) => (
        <li
          key={key}
          title={`${name}: ${formatNumber(count)} ${unit}`}
          className="flex flex-col gap-1 text-body"
        >
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate font-semibold">{content ?? name}</span>
            <span className="tabular-nums">
              {formatNumber(count)}
              <span className="sr-only"> {unit}</span>
            </span>
          </span>
          <span className="h-2 overflow-hidden rounded-full bg-tile-green">
            <span
              style={{ width: `${Math.max((count / most) * 100, 2)}%` }}
              className="block h-full rounded-full bg-brand-green"
            />
          </span>
        </li>
      ))}
    </ol>
  );
}
