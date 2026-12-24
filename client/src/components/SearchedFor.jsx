import { Button } from './Button.jsx';
import { t } from '../i18n/t.js';

/** Says a list is narrowed to some words, on pages that have no filter form. */
export const SearchedFor = ({ words, onClear }) =>
  words ? (
    <p className="flex flex-wrap items-center gap-3 text-body">
      <span className="min-w-0 break-words">{t('common.showingOnlyWords', { words })}</span>
      <Button onClick={onClear} variant="quiet">
        {t('common.showAll')}
      </Button>
    </p>
  ) : null;
