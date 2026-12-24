import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { WhatsAppIcon } from '../../components/WhatsAppIcon.jsx';
import { apiSend } from '../../lib/api.js';
import { formatPhone } from '../../lib/format.js';
import { useAction, useGuard } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

const callTo = (phone) => `tel:${phone}`;
const chatTo = (phone, title) =>
  `https://wa.me/${phone.slice(1)}?text=${encodeURIComponent(t('listings.hiISawTitleOn', { title }))}`;

/**
 * Calling or writing to the owner of a home, bike or car. As on every listing, the number is only asked for when someone signed in
 * wants it; the first press fetches it and carries on, and from then on both buttons are plain links.
 */
export function OwnerContact({ listing: { id, title } }) {
  const guard = useGuard();
  const contact = useAction(() => apiSend('POST', `/listings/${id}/contact`));
  const phone = contact.data?.data.phone;
  const reach = (open) =>
    guard(() => contact.mutate(undefined, { onSuccess: ({ data }) => open(data.phone) }));
  const call = phone
    ? { href: callTo(phone) }
    : {
        disabled: contact.isPending,
        onClick: () => reach((number) => window.location.assign(callTo(number))),
      };
  // A browser that blocks the new tab leaves the link itself to press.
  const chat = phone
    ? { href: chatTo(phone, title), target: '_blank', rel: 'noreferrer' }
    : {
        disabled: contact.isPending,
        onClick: () => reach((number) => window.open(chatTo(number, title), '_blank', 'noreferrer')),
      };
  return (
    <section aria-label={t('listings.contactTheOwner')} className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-3">
        <Button {...call} variant="outline" size="lg" className="flex-auto whitespace-nowrap">
          <Icon name="call" size={20} />
          {t('listings.callOwner')}
        </Button>
        <Button {...chat} size="lg" className="flex-auto whitespace-nowrap">
          <WhatsAppIcon />
          {t('listings.chatOnWhatsapp')}
        </Button>
      </div>
      <p role="status" className="text-center text-small text-ink-muted empty:hidden">
        {phone && t('listings.ownersNumberPhone', { phone: formatPhone(phone) })}
      </p>
      <FormError error={contact.error} />
    </section>
  );
}
