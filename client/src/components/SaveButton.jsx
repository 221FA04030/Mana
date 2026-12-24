import { useAction, useGuard } from '../features/auth/useAuth.js';
import { apiSend } from '../lib/api.js';
import { Button } from './Button.jsx';
import { FormError } from './Field.jsx';
import { Icon } from './Icon.jsx';
import { t } from '../i18n/t.js';

/** Keeps a listing, place or event under Activity > Saved. `isIcon`: only the heart, on a card's photo; `isFlat`: beside words; `isSmall`: on a small photo, as easy to press; `isBookmark`: where a heart already means a like. */
export function SaveButton({
  kind,
  item,
  isIcon = false,
  isFlat = false,
  isSmall = false,
  isBookmark = false,
}) {
  const guard = useGuard();
  const save = useAction((next) => apiSend(next ? 'PUT' : 'DELETE', `/saved/${kind}/${item.id}`), {
    refresh: [[kind, item.id], ['saved']],
    done: (_answer, next) =>
      next
        ? ['success', t('common.addedToYourSavedItems'), t('common.findItUnderSavedIn')]
        : ['info', t('common.removedFromYourSavedItems')],
  });
  const isSaved = save.isPending ? save.variables : item.isSaved;
  const toggle = () => guard(() => save.mutate(!isSaved));
  if (isIcon) {
    return (
      <button
        type="button"
        aria-pressed={isSaved}
        aria-label={t('common.saveName', { name: item.name ?? item.title })}
        disabled={save.isPending}
        onClick={toggle}
        className={`relative inline-flex ${isSmall ? "h-8 w-8 after:absolute after:-inset-1.5 after:content-['']" : 'h-10 w-10'} items-center justify-center rounded-full transition-colors hover:bg-surface-soft ${isFlat ? '' : 'bg-surface shadow-card'} ${isSaved ? 'text-coral-red' : 'text-ink'}`}
      >
        <Icon name={isSaved ? 'favorite_fill' : 'favorite'} size={isSmall ? 18 : 20} />
      </button>
    );
  }
  return (
    <>
      <Button
        aria-pressed={isSaved}
        disabled={save.isPending}
        onClick={toggle}
        variant={isSaved ? 'chosen' : 'quiet'}
      >
        <Icon name={isBookmark ? 'bookmark' : isSaved ? 'favorite_fill' : 'favorite'} size={16} />
        {isSaved ? t('common.saved') : t('common.save')}
      </Button>
      <FormError error={save.error} />
    </>
  );
}
