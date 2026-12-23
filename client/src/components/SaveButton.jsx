import { useAction, useGuard } from '../features/auth/useAuth.js';
import { apiSend } from '../lib/api.js';
import { Button } from './Button.jsx';
import { FormError } from './Field.jsx';
import { Icon } from './Icon.jsx';

/** Keeps a listing, place or event under Activity > Saved. */
export function SaveButton({ kind, item }) {
  const guard = useGuard();
  const save = useAction((next) => apiSend(next ? 'PUT' : 'DELETE', `/saved/${kind}/${item.id}`), {
    refresh: [[kind, item.id], ['saved']],
    done: (_answer, next) => (next ? 'Added to your saved items!' : 'Removed from your saved items.'),
  });
  const isSaved = save.isPending ? save.variables : item.isSaved;
  return (
    <>
      <Button
        aria-pressed={isSaved}
        disabled={save.isPending}
        onClick={() => guard(() => save.mutate(!isSaved))}
        variant={isSaved ? 'chosen' : 'quiet'}
      >
        <Icon name={isSaved ? 'favorite_fill' : 'favorite'} size={16} />
        {isSaved ? 'Saved' : 'Save'}
      </Button>
      <FormError error={save.error} />
    </>
  );
}
