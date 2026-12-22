import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Field, Form, FormError, Select } from '../../../components/Field.jsx';
import { apiSend } from '../../../lib/api.js';
import { formatDay } from '../../../lib/format.js';
import { toDateBox } from '../../../lib/tenaliTime.js';
import { useAdminAction } from '../useAdmin.jsx';
import { Panel } from './parts.jsx';

/** Why something is not at the top of Home now, or null when it may be. */
function reasonNot({ status, isEnded, kind, startsAt, photos, carouselFrom, carouselUntil }) {
  const now = new Date();
  if (status !== 'approved') return 'It is not approved.';
  if (isEnded) return 'It is over.';
  if (!photos.length) return 'It has no photo.';
  if (kind === 'promotion' && new Date(startsAt) > now) return `It starts on ${formatDay(startsAt)}.`;
  if (carouselFrom && new Date(carouselFrom) > now) return `It shows from ${formatDay(carouselFrom)}.`;
  if (carouselUntil && new Date(carouselUntil) <= now) return 'Its last day there has passed.';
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
      title="Homepage carousel"
      about={reason ? `Not shown now. ${reason}` : 'It can show now. Home has room for the first 10.'}
      action={isFeatured && <Badge tone="green">Featured</Badge>}
    >
      {item.may.approve && (
        <Form key={[isFeatured, carouselPriority, carouselFrom, carouselUntil].join()} onSubmit={onSubmit}>
          <Select
            label="Featured"
            name="isFeatured"
            options={{ false: 'No', true: 'Yes, before everything not featured' }}
            defaultValue={String(isFeatured)}
          />
          <Field
            label="Priority"
            name="carouselPriority"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            hint="0 to 100. Higher comes first."
            defaultValue={carouselPriority}
            error={errors.carouselPriority}
          />
          <Field
            label="First day in the carousel (optional)"
            name="carouselFrom"
            type="date"
            defaultValue={toDateBox(carouselFrom)}
            error={errors.carouselFrom}
          />
          <Field
            label="Last day in the carousel (optional)"
            name="carouselUntil"
            type="date"
            hint="It leaves earlier if it ends earlier."
            defaultValue={toDateBox(carouselUntil)}
            error={errors.carouselUntil}
          />
          <FormError error={save.error} />
          <Button type="submit" isBusy={save.isPending} className="self-start">
            Save carousel settings
          </Button>
        </Form>
      )}
    </Panel>
  );
}
