import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Field, Form, FormError, Select } from '../../../components/Field.jsx';
import { apiSend } from '../../../lib/api.js';
import { formatDay } from '../../../lib/format.js';
import { toDateBox } from '../../../lib/tenaliTime.js';
import { useAdminAction } from '../useAdmin.jsx';
import { Panel } from './parts.jsx';
import { t } from '../../../i18n/t.js';

/** Why something is not at the top of Home now, or null when it may be. */
function reasonNot({ status, isEnded, kind, startsAt, photos, carouselFrom, carouselUntil }) {
  const now = new Date();
  if (status !== 'approved') return t('admin.itIsNotApproved');
  if (isEnded) return t('admin.itIsOver');
  if (!photos.length) return t('admin.itHasNoPhoto');
  if (kind === 'promotion' && new Date(startsAt) > now)
    return t('admin.itStartsOnStartsat', { startsAt: formatDay(startsAt) });
  if (carouselFrom && new Date(carouselFrom) > now)
    return t('admin.itShowsFromCarouselfrom', { carouselFrom: formatDay(carouselFrom) });
  if (carouselUntil && new Date(carouselUntil) <= now) return t('admin.itsLastDayThereHas');
  return null;
}

/** Whether Home's hero shows this first, how high, and on which days. */
export function CarouselPanel({ item, path }) {
  const save = useAdminAction((body) => apiSend('PUT', `${path}/carousel`, body));
  const errors = save.error?.fields ?? {};
  const reason = reasonNot(item);
  const { isFeatured, carouselPriority, carouselFrom, carouselUntil } = item;

  function onSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    save.mutate({
      isFeatured: values.isFeatured === 'true',
      carouselPriority: Number(values.carouselPriority),
      carouselFrom: values.carouselFrom || null,
      carouselUntil: values.carouselUntil || null,
    });
  }

  return (
    <Panel
      title={t('admin.homepageCarousel')}
      about={reason ? t('admin.notShownNowReason', { reason }) : t('admin.itCanShowNowHome')}
      action={isFeatured && <Badge tone="green">{t('admin.featured')}</Badge>}
    >
      {item.may.approve && (
        <Form key={[isFeatured, carouselPriority, carouselFrom, carouselUntil].join()} onSubmit={onSubmit}>
          <Select
            label={t('admin.featured')}
            name="isFeatured"
            options={{ false: t('common.no'), true: t('admin.yesBeforeEverythingNotFeatured') }}
            defaultValue={String(isFeatured)}
          />
          <Field
            label={t('admin.priority')}
            name="carouselPriority"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            hint={t('admin.n0To100HigherComes')}
            defaultValue={carouselPriority}
            error={errors.carouselPriority}
          />
          <Field
            label={t('admin.firstDayInTheCarousel')}
            name="carouselFrom"
            type="date"
            defaultValue={toDateBox(carouselFrom)}
            error={errors.carouselFrom}
          />
          <Field
            label={t('admin.lastDayInTheCarousel')}
            name="carouselUntil"
            type="date"
            hint={t('admin.itLeavesEarlierIfIt')}
            defaultValue={toDateBox(carouselUntil)}
            error={errors.carouselUntil}
          />
          <FormError error={save.error} />
          <Button type="submit" isBusy={save.isPending} className="self-start">
            {t('admin.saveCarouselSettings')}
          </Button>
        </Form>
      )}
    </Panel>
  );
}
