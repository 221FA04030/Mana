import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';

/** A list page's main button, beside its search box: Add Hotel, Add Event. */
export const PostButton = ({ to, children }) => (
  <Button to={to} size="lg" className="shrink-0 whitespace-nowrap shadow-card">
    <Icon name="add" size={20} />
    {children}
  </Button>
);
