import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { t } from '../i18n/t.js';

/** Beside every DeleteButton: a link to the form, or `onClick` where the form opens in place. */
export const EditButton = ({ variant = 'quiet', ...rest }) => (
  <Button variant={variant} {...rest}>
    <Icon name="edit" size={16} />
    {t('common.edit')}
  </Button>
);
