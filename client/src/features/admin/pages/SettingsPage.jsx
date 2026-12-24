import { useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { Field, FormError } from '../../../components/Field.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { apiSend } from '../../../lib/api.js';
import { SECTIONS } from '../nav.js';
import { AdminHead, ConfirmDialog, Loaded, Panel } from '../ui/parts.jsx';
import { useAdmin, useAdminAction } from '../useAdmin.jsx';
import { formatMoment } from '../words.js';
import { t } from '../../../i18n/t.js';

/** A switch with its name and what it does. */
function Switch({ label, hint, isOn, disabled, onChange }) {
  return (
    <label className="flex min-h-control items-center justify-between gap-4 py-1.5">
      <span className="min-w-0">
        <span className="block text-body font-bold">{label}</span>
        {hint && <span className="block text-small text-ink-muted">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="h-6 w-6 shrink-0 accent-brand-green"
        checked={isOn}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Only what was changed is sent, so two administrators do not undo each other. */
const changesOf = (values, saved) => {
  const { features, ...rest } = values;
  const changed = Object.fromEntries(
    Object.entries(rest).filter(([name, value]) => !same(value, saved[name])),
  );
  const switched = Object.fromEntries(
    Object.entries(features).filter(([name, value]) => value !== (saved.features?.[name] ?? true)),
  );
  return Object.keys(switched).length ? { ...changed, features: switched } : changed;
};

function SettingsForm({ data }) {
  const { values: saved, mayUpdate, mayUpdateProtected, updatedAt } = data;
  const [values, setValues] = useState({
    ...saved,
    maintenanceMessage: saved.maintenanceMessage ?? '',
    features: { ...saved.features },
  });
  const [isAsking, setAsking] = useState(false);
  const save = useAdminAction((body) => apiSend('PATCH', '/admin/settings', body));
  const changes = changesOf(values, { ...saved, maintenanceMessage: saved.maintenanceMessage ?? '' });
  const errors = save.error?.fields ?? {};
  const set = (name) => (value) => setValues({ ...values, [name]: value });
  const bind = (name, isProtected) => ({
    isOn: Boolean(values[name]),
    disabled: isProtected ? !mayUpdateProtected || !mayUpdate : !mayUpdate,
    onChange: set(name),
  });
  const send = () => save.mutate(changes, { onSuccess: () => setAsking(false) });
  const isDrastic = changes.maintenance === true || changes.registration === false;
  function onSubmit(event) {
    event.preventDefault();
    if (isDrastic) setAsking(true);
    else send();
  }
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      {!mayUpdate && <Notice>{t('admin.youCanLookAtThe')}</Notice>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title={t('admin.features')} about={t('admin.switchedOffASectionDisappears')}>
          <div className="divide-y divide-border">
            {SECTIONS.map(({ key, label }) => (
              <Switch
                key={key}
                label={label}
                isOn={values.features[key] ?? true}
                disabled={!mayUpdate}
                onChange={(isOn) => setValues({ ...values, features: { ...values.features, [key]: isOn } })}
              />
            ))}
          </div>
        </Panel>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title={t('admin.content')}>
            <div className="divide-y divide-border">
              <Switch
                label={t('admin.checkListingsFirst')}
                hint={t('admin.newAndEditedBuyAnd')}
                {...bind('reviewListings')}
              />
              <Switch
                label={t('admin.photoUploads')}
                hint={t('admin.membersCanAddPhotos')}
                {...bind('uploads')}
              />
              <Switch
                label={t('admin.announcements')}
                hint={t('admin.administratorsWithPermissionCanSend')}
                {...bind('announcements')}
              />
            </div>
          </Panel>
          <Panel title={t('admin.accessAndSecurity')} about={t('admin.onlyASuperAdminChanges')}>
            <div className="divide-y divide-border">
              <Switch
                label={t('admin.newAccounts')}
                hint={t('admin.peopleCanSignUp')}
                {...bind('registration', true)}
              />
              <Switch
                label={t('admin.maintenance')}
                hint={t('admin.membersSeeAMessageInstead')}
                {...bind('maintenance', true)}
              />
            </div>
            <Field
              label={t('admin.maintenanceMessage')}
              maxLength={200}
              value={values.maintenanceMessage}
              disabled={!mayUpdateProtected}
              onChange={(event) => set('maintenanceMessage')(event.target.value)}
              error={errors.maintenanceMessage}
            />
            <Field
              label={t('admin.askForThePasswordAgain')}
              type="number"
              min={5}
              max={120}
              value={values.confirmMinutes ?? ''}
              disabled={!mayUpdateProtected}
              onChange={(event) => set('confirmMinutes')(event.target.valueAsNumber || null)}
              hint={t('admin.beforeRolesAccountsAndSettings')}
              error={errors.confirmMinutes}
            />
          </Panel>
          <Panel title={t('admin.nameAndBranding')}>
            <p className="text-body text-ink-muted">{t('admin.manaTenalisNameLogoAnd')}</p>
          </Panel>
        </div>
      </div>
      {!isAsking && <FormError error={save.error} />}
      {mayUpdate && (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" isBusy={save.isPending} disabled={!Object.keys(changes).length}>
            {t('admin.saveSettings')}
          </Button>
          <span role="status" className="text-small text-ink-muted">
            {save.isSuccess && !Object.keys(changes).length
              ? t('common.saved')
              : updatedAt && t('admin.lastChangedUpdatedat', { updatedAt: formatMoment(updatedAt) })}
          </span>
        </div>
      )}
      {isAsking && (
        <ConfirmDialog
          title={t('admin.areYouSure')}
          confirm={t('admin.saveSettings')}
          isDanger
          action={save}
          onClose={() => setAsking(false)}
          onConfirm={send}
        >
          {changes.maintenance && <p>{t('admin.everyMemberIsShutOut')}</p>}
          {changes.registration === false && <p>{t('admin.nobodyNewCanCreateAn')}</p>}
        </ConfirmDialog>
      )}
    </form>
  );
}

export function SettingsPage() {
  const query = useAdmin('/settings', {}, { refetchOnWindowFocus: false });
  return (
    <>
      <AdminHead title={t('admin.platformSettings')} about={t('admin.howManaTenaliBehavesFor')} />
      <Loaded query={query} title={t('admin.theSettings')}>
        {(data) => <SettingsForm key={data.updatedAt} data={data} />}
      </Loaded>
    </>
  );
}
