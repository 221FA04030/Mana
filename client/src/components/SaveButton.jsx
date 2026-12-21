import { useAction, useGuard } from '../features/auth/useAuth.js';
import { apiSend } from '../lib/api.js';
import { FormError } from './Field.jsx';
import { Icon } from './Icon.jsx';
import { quietButton } from './PagedList.jsx';

/** Keeps a listing, place or event under Activity > Saved. */
export function SaveButton({ kind, item }) {
  const guard = useGuard();
  const save = useAction((next) => apiSend(next ? 'PUT' : 'DELETE', `/saved/${kind}/${item.id}`), {
    refresh: [[kind, item.id], ['saved']],
  });
  const isSaved = save.isPending ? save.variables : item.isSaved;
  return (
    <>
      <button
        type="button"
        aria-pressed={isSaved}
        disabled={save.isPending}
        onClick={() => guard(() => save.mutate(!isSaved))}
        className={`${quietButton} inline-flex items-center gap-1.5 ${isSaved ? 'text-coral-red' : ''}`}
      >
        <Icon name={isSaved ? 'favorite_fill' : 'favorite'} size={16} />
        {isSaved ? 'Saved' : 'Save'}
      </button>
      <FormError error={save.error} />
    </>
  );
}
