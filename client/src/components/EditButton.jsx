import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';

/** Beside every DeleteButton: a link to the form, or `onClick` where the form opens in place. */
export const EditButton = ({ variant = 'quiet', ...rest }) => (
  <Button variant={variant} {...rest}>
    <Icon name="edit" size={16} />
    Edit
  </Button>
);
