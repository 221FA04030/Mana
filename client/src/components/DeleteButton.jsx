import { useState } from 'react';
import { Button } from './Button.jsx';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';

/**
 * Deletes something a person made, once they have said yes. `what` names it: "this listing". `isBusy` shows that it is
 * being deleted; `disabled` is for while something else is going on.
 */
export function DeleteButton({ what, onConfirm, isBusy, disabled, variant = 'quiet', size, className }) {
  const [isAsking, setAsking] = useState(false);
  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        isBusy={isBusy}
        disabled={disabled}
        aria-haspopup="dialog"
        onClick={() => setAsking(true)}
      >
        {!isBusy && <Icon name="delete" size={16} />}
        {isBusy ? 'Deleting…' : 'Delete'}
      </Button>
      {isAsking && (
        <Dialog title={`Delete ${what}?`} onClose={() => setAsking(false)}>
          <p className="text-body font-normal text-ink">
            Are you sure you want to delete {what}? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="quiet" size="lg" onClick={() => setAsking(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="lg"
              onClick={() => {
                setAsking(false);
                onConfirm();
              }}
            >
              Yes, delete
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
