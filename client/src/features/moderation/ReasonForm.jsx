import { Field } from '../../components/Field.jsx';
import { quietButton } from '../../components/PagedList.jsx';
import { pillButton } from '../../components/StateCard.jsx';

/** Asks an admin for the reason the owner will read. `action` is the mutation it feeds. */
export function ReasonForm({ label, action, onSend, onCancel }) {
  function onSubmit(event) {
    event.preventDefault();
    onSend(new FormData(event.currentTarget).get('note'));
  }
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2">
      <Field label="Reason for the owner" name="note" maxLength={300} error={action.error?.fields?.note} />
      <span className="flex gap-2">
        <button type="submit" disabled={action.isPending} className={`${pillButton} disabled:opacity-60`}>
          {label}
        </button>
        <button type="button" onClick={onCancel} className={quietButton}>
          Cancel
        </button>
      </span>
    </form>
  );
}
