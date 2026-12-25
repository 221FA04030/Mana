import { useQueries } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/Button.jsx';
import { CheckGroup, Field, Form, FormError, Select, TextArea } from '../../../components/Field.jsx';
import { LocalitySelect } from '../../../components/LocalitySelect.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { PhotoPicker } from '../../../components/PhotoPicker.jsx';
import { can, canContent } from '../../../lib/access.js';
import { apiGet, apiSend } from '../../../lib/api.js';
import { useAuthOptions, useMe } from '../../auth/useAuth.js';
import { boxFor, FORMS, readForm } from '../contentFields.js';
import { RENTALS, SECTION, SECTIONS } from '../nav.js';
import { AdminHead, Loaded, Panel } from '../ui/parts.jsx';
import { PersonPicker } from '../ui/PersonPicker.jsx';
import { useAdmin, useAdminAction } from '../useAdmin.jsx';
import { t } from '../../../i18n/t.js';

function Box({ field, value, error }) {
  const { name, label, hint, options, maxLength, isLong, isLocality } = field;
  const box = boxFor(field, value);
  const shared = { label, name, hint, error, defaultValue: box.value };
  if (isLocality) {
    return (
      <LocalitySelect
        label={label}
        defaultValue={value}
        emptyLabel={t('common.chooseALocality')}
        error={error}
      />
    );
  }
  if (field.kind === 'many')
    return <CheckGroup label={label} name={name} options={options} defaultValue={value ?? []} />;
  if (options) return <Select {...shared} options={options} defaultValue={String(box.value)} />;
  if (isLong) return <TextArea {...shared} rows={5} maxLength={maxLength} />;
  return (
    <Field {...shared} type={box.type} maxLength={maxLength} min={box.type === 'number' ? 0 : undefined} />
  );
}

const PLACES = ['restaurants', 'streetfood', 'hotels', 'services', 'businesses'];

/** What an offer is for: its owner's own live places and events, as far as this administrator may see them. */
function TargetSelect({ ownerId, fields, error }) {
  const { user } = useMe();
  const modules = SECTIONS.filter(({ key, need }) => [...PLACES, 'events'].includes(key) && can(user, need));
  const lists = useQueries({
    queries: modules.map(({ key }) => ({
      queryKey: ['admin', `/content/${key}`, { owner: ownerId, status: 'live' }],
      queryFn: ({ signal }) =>
        apiGet(`/admin/content/${key}`, { query: { owner: ownerId, status: 'live' }, signal }),
    })),
  });
  const found = lists.flatMap(({ data }) => data?.data ?? []);
  const current = fields?.targetId ? `${fields.targetType}:${fields.targetId}` : null;
  const options = Object.fromEntries(found.map(({ kind, id, name }) => [`${kind}:${id}`, name]));
  if (current && !options[current]) options[current] = t('admin.asItIsNow');
  if (!Object.keys(options).length) return error ? <Notice tone="error">{error}</Notice> : null;
  return (
    <Select
      key={found.length}
      label={t('admin.theOwnersBusinessOrEvent')}
      name="target"
      options={{ '': t('common.nothingInParticular'), ...options }}
      defaultValue={current ?? ''}
      error={error}
    />
  );
}

/** The API names one line of a box as items.0.price: its problem shows at the box. */
const errorOf = (errors, name) =>
  errors[name] ?? Object.entries(errors).find(([key]) => key.startsWith(`${name}.`))?.[1];

function ContentForm({ module, item }) {
  const { user } = useMe();
  const navigate = useNavigate();
  const uploads = useAuthOptions()?.uploads;
  const { noun, to } = SECTION[module];
  const { fields, purpose, max } = FORMS[module];
  const asked = useSearchParams()[0].get('placement') === 'banner' ? 'banner' : 'offer';
  const [owner, setOwner] = useState(null);
  const [photos, setPhotos] = useState(item?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const [placement, setPlacement] = useState(item?.fields.placement ?? asked);
  const save = useAdminAction((body) =>
    item
      ? apiSend('PUT', `/admin/content/${module}/${item.id}`, { version: item.version, item: body })
      : apiSend('POST', `/admin/content/${module}`, { ownerId: owner?.id, item: body }),
  );
  const errors = save.error?.fields ?? {};
  const isApproved =
    item?.status === 'approved' || (RENTALS.includes(module) && ['active', 'closed'].includes(item?.status));
  const needsCheck = !['community'].includes(module);

  function onSubmit(event) {
    event.preventDefault();
    const body = { ...readForm(module, event.currentTarget), photoIds: photos.map(({ id }) => id) };
    const target = new FormData(event.currentTarget).get('target');
    if (target) [body.targetType, body.targetId] = target.split(':');
    save.mutate(body, {
      onSuccess: (answer) => navigate(`${to}/${item?.id ?? answer.data.id}`, { replace: true }),
    });
  }

  return (
    <Panel className="max-w-narrow">
      <Form
        onSubmit={onSubmit}
        onChange={(event) => event.target.name === 'placement' && setPlacement(event.target.value)}
      >
        {!item && can(user, 'users.view') && (
          <>
            {owner ? (
              <p className="flex items-center justify-between gap-2 text-body">
                <span className="min-w-0">
                  {t('admin.for')} <span className="font-bold">{owner.name}</span>
                </span>
                <Button size="sm" variant="quiet" onClick={() => setOwner(null)}>
                  {t('admin.change')}
                </Button>
              </p>
            ) : (
              <PersonPicker
                label={t('admin.ownerOptional')}
                hint={t('admin.leaveItEmptyToAdd')}
                onPick={setOwner}
              />
            )}
            {errors.ownerId && <Notice tone="error">{errors.ownerId}</Notice>}
          </>
        )}
        {module === 'offers' && (
          <TargetSelect
            key={owner?.id}
            ownerId={item?.owner.id ?? owner?.id ?? user.id}
            fields={item?.fields}
            error={errors.targetId ?? errors.targetType}
          />
        )}
        {fields
          .filter(({ onlyFor }) => !onlyFor || onlyFor === placement)
          .map((field) => (
            <Box
              key={field.name}
              field={field}
              value={item?.fields[field.name] ?? (field.name === 'placement' ? asked : undefined)}
              error={errorOf(errors, field.name)}
            />
          ))}
        {uploads && (
          <PhotoPicker
            purpose={purpose}
            max={max}
            photos={photos}
            onChange={setPhotos}
            onBusy={setUploading}
          />
        )}
        {needsCheck && !item && (
          <p className="text-small text-ink-muted">{t('admin.itFollowsTheUsualApproval')}</p>
        )}
        {item && needsCheck && !canContent(user, module, 'approve') && isApproved && (
          <Notice tone="warning">{t('admin.yourChangeIsCheckedAgain')}</Notice>
        )}
        <FormError error={save.error} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="lg" isBusy={save.isPending} disabled={isUploading}>
            {item ? t('common.saveChanges') : t('admin.addNoun', { noun })}
          </Button>
          <Button to={item ? `${to}/${item.id}` : to} size="lg" variant="quiet">
            {t('common.cancel')}
          </Button>
        </div>
      </Form>
    </Panel>
  );
}

const NotYours = () => <Notice tone="error">{t('admin.yourRoleDoesntIncludeThis2')}</Notice>;

export function NewContentPage({ module }) {
  const { user } = useMe();
  const { noun } = SECTION[module];
  return (
    <>
      <AdminHead title={t('admin.addArticleNoun', { article: /^[aeiou]/.test(noun) ? 'an' : 'a', noun })} />
      {canContent(user, module, 'create') ? <ContentForm module={module} /> : <NotYours />}
    </>
  );
}

export function EditContentPage({ module }) {
  const { id } = useParams();
  // Read once: a refresh while typing must not replace the form.
  const query = useAdmin(
    `/content/${module}/${id}`,
    {},
    { refetchOnWindowFocus: false, refetchOnReconnect: false },
  );
  return (
    <>
      <AdminHead title={t('common.editNoun', { noun: SECTION[module].noun })} />
      <Loaded query={query} title={t('admin.thisNoun', { noun: SECTION[module].noun })}>
        {(item) =>
          item.may.update ? <ContentForm key={item.version} module={module} item={item} /> : <NotYours />
        }
      </Loaded>
    </>
  );
}
