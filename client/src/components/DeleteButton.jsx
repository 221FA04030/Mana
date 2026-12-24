import { useState } from 'react';
import { Button } from './Button.jsx';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';
import { t } from '../i18n/t.js';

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
        {isBusy ? t('common.deleting') : t('common.delete')}
      </Button>
      {isAsking && (
        <Dialog title={t('common.deleteWhat', { what })} onClose={() => setAsking(false)}>
          <p className="text-body font-normal text-ink">{t('common.areYouSureYouWant', { what })}</p>
          <div className="flex justify-end gap-2">
            <Button variant="quiet" size="lg" onClick={() => setAsking(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              size="lg"
              onClick={() => {
                setAsking(false);
                onConfirm();
              }}
            >
              {t('common.yesDelete')}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
