import { Button } from '../../components/Button.jsx';
import { Field } from '../../components/Field.jsx';
import { t } from '../../i18n/t.js';

/** Asks an admin for the reason the owner will read. `action` is the mutation it feeds. */
export function ReasonForm({ label, action, onSend, onCancel }) {
  function onSubmit(event) {
    event.preventDefault();
    onSend(new FormData(event.currentTarget).get('note'));
  }
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2">
      <Field
        label={t('common.reasonForTheOwner')}
        name="note"
        maxLength={300}
        error={action.error?.fields?.note}
      />
      <span className="flex gap-2">
        <Button type="submit" disabled={action.isPending}>
          {label}
        </Button>
        <Button onClick={onCancel} variant="quiet">
          {t('common.cancel')}
        </Button>
      </span>
    </form>
  );
}
