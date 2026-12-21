import { useState } from 'react';
import { quietButton } from './PagedList.jsx';

/** The phone's own share sheet where there is one; otherwise copies the link. */
export function ShareButton({ title, path }) {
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
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={share} className={quietButton}>
        Share
      </button>
      <span role="status" className="text-[12px] font-semibold break-all text-brand-green">
        {note}
      </span>
    </span>
  );
}
