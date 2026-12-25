import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';
import { t } from '../i18n/t.js';

/** Call and Directions, each only when there is something to call or go to. */
export function ContactLinks({
  phone,
  where,
  isMain = true,
  call = t('common.call'),
  directions = t('common.directions'),
}) {
  const destination = [...where.filter(Boolean), 'Tenali, Andhra Pradesh'].join(', ');
  return (
    <div className="flex gap-2">
      {phone && (
        <Button href={`tel:${phone}`} variant={isMain ? 'primary' : 'quiet'} size="lg" className="flex-1">
          <Icon name="call" size={18} />
          {call}
        </Button>
      )}
      {where[0] && (
        <Button
          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`}
          target="_blank"
          rel="noreferrer"
          variant="quiet"
          size="lg"
          className="flex-1"
        >
          <Icon name="directions" size={18} />
          {directions}
        </Button>
      )}
    </div>
  );
}
