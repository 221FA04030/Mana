import { useState } from 'react';
import { Button } from './Button.jsx';
import { Icon } from './Icon.jsx';

/** The phone's own share sheet where there is one; otherwise copies the link. */
export function ShareButton({ title, path, look = { variant: 'quiet' } }) {
  const [note, setNote] = useState('');

  async function share() {
    const url = window.location.origin + path;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setNote('Link copied');
      }
    } catch (err) {
      // Closing the share sheet is a choice, not a failure.
      if (err.name !== 'AbortError') setNote(`Copy this link: ${url}`);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center">
      <Button onClick={share} {...look}>
        <Icon name="share" size={16} />
        Share
      </Button>
      <span role="status" className="text-small font-semibold break-all not-empty:ml-2 text-brand-green">
        {note}
      </span>
    </span>
  );
}
