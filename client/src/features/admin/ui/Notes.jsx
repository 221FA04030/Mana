import { Button } from '../../../components/Button.jsx';
import { FormError, TextArea } from '../../../components/Field.jsx';
import { apiSend } from '../../../lib/api.js';
import { useAdminAction } from '../useAdmin.jsx';
import { actionName, formatMoment } from '../words.js';
import { Panel, Timeline } from './parts.jsx';

/** What staff tell each other about an item. The owner never sees these. */
export function Notes({ notes, path, mayAdd }) {
  const add = useAdminAction(
    (text) => apiSend('POST', `/admin${path}/notes`, { text }),
    'Note added successfully!',
  );
  function onSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = new FormData(form).get('text').trim();
    if (text) add.mutate(text, { onSuccess: () => form.reset() });
  }
  return (
    <Panel title="Internal notes" about="Only staff see these.">
      <Timeline
        empty="No notes yet."
        items={notes.map(({ id, by, text, at }) => ({ id, title: text, when: `${by}, ${formatMoment(at)}` }))}
      />
      {mayAdd && (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-2">
          <TextArea
            label="Add a note"
            name="text"
            rows={3}
            maxLength={1000}
            error={add.error?.fields?.text}
          />
          <FormError error={add.error} />
          <Button type="submit" variant="soft" isBusy={add.isPending} className="self-start">
            Save note
          </Button>
        </form>
      )}
    </Panel>
  );
}

export const History = ({ history }) => (
  <Panel title="Decision history">
    <Timeline
      empty="Nothing has been decided here yet."
      items={history.map(({ id, by, action, note, at }) => ({
        id,
        title: actionName(action),
        note,
        when: `${by}, ${formatMoment(at)}`,
      }))}
    />
  </Panel>
);
