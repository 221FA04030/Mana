import { useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { Field, FormError } from '../../../components/Field.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { apiSend } from '../../../lib/api.js';
import { SECTIONS } from '../nav.js';
import { AdminHead, ConfirmDialog, Loaded, Panel } from '../ui/parts.jsx';
import { useAdmin, useAdminAction } from '../useAdmin.jsx';
import { formatMoment } from '../words.js';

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
      {!mayUpdate && <Notice>You can look at the settings but not change them.</Notice>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel
          title="Features"
          about="Switched off, a section disappears for members. Nothing in it is deleted."
        >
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
          <Panel title="Content">
            <div className="divide-y divide-border">
              <Switch
                label="Check listings first"
                hint="New and edited Buy & Sell and rental listings wait for approval, as places and events always do."
                {...bind('reviewListings')}
              />
              <Switch label="Photo uploads" hint="Members can add photos." {...bind('uploads')} />
              <Switch
                label="Announcements"
                hint="Administrators with permission can send them."
                {...bind('announcements')}
              />
            </div>
          </Panel>
          <Panel title="Access and security" about="Only a Super Admin changes these.">
            <div className="divide-y divide-border">
              <Switch label="New accounts" hint="People can sign up." {...bind('registration', true)} />
              <Switch
                label="Maintenance"
                hint="Members see a message instead of the site. Administrators can still use it."
                {...bind('maintenance', true)}
              />
            </div>
            <Field
              label="Maintenance message"
              maxLength={200}
              value={values.maintenanceMessage}
              disabled={!mayUpdateProtected}
              onChange={(event) => set('maintenanceMessage')(event.target.value)}
              error={errors.maintenanceMessage}
            />
            <Field
              label="Ask for the password again after (minutes)"
              type="number"
              min={5}
              max={120}
              value={values.confirmMinutes ?? ''}
              disabled={!mayUpdateProtected}
              onChange={(event) => set('confirmMinutes')(event.target.valueAsNumber || null)}
              hint="Before roles, accounts and settings are changed"
              error={errors.confirmMinutes}
            />
          </Panel>
          <Panel title="Name and branding">
            <p className="text-body text-ink-muted">
              Mana Tenali&apos;s name, logo and colours are part of the site itself and are changed in its
              code. Passwords and service keys stay on the server and are never shown here.
            </p>
          </Panel>
        </div>
      </div>
      {!isAsking && <FormError error={save.error} />}
      {mayUpdate && (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" isBusy={save.isPending} disabled={!Object.keys(changes).length}>
            Save settings
          </Button>
          <span role="status" className="text-small text-ink-muted">
            {save.isSuccess && !Object.keys(changes).length
              ? 'Saved'
              : updatedAt && `Last changed ${formatMoment(updatedAt)}`}
          </span>
        </div>
      )}
      {isAsking && (
        <ConfirmDialog
          title="Are you sure?"
          confirm="Save settings"
          isDanger
          action={save}
          onClose={() => setAsking(false)}
          onConfirm={send}
        >
          {changes.maintenance && <p>Every member is shut out until you switch maintenance off again.</p>}
          {changes.registration === false && <p>Nobody new can create an account.</p>}
        </ConfirmDialog>
      )}
    </form>
  );
}

export function SettingsPage() {
  const query = useAdmin('/settings', {}, { refetchOnWindowFocus: false });
  return (
    <>
      <AdminHead title="Platform Settings" about="How Mana Tenali behaves for everyone" />
      <Loaded query={query} title="The settings">
        {(data) => <SettingsForm key={data.updatedAt} data={data} />}
      </Loaded>
    </>
  );
}
