import { useEffect, useRef, useState } from 'react';

const SCRIPT = 'https://accounts.google.com/gsi/client';
let loading;

function loadGoogle() {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => {
      loading = undefined; // a later visit may try again
      script.remove();
      reject(new Error('Google did not load'));
    };
    document.head.append(script);
  });
  return loading;
}

/** Google's own button (their rules ask for it). Shown only when the server has a Google client id. */
export function GoogleButton({ clientId, onCredential }) {
  const holder = useRef(null);
  const callback = useRef(onCredential);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    callback.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let gone = false;
    loadGoogle()
      .then((google) => {
        if (gone) return;
        google.initialize({
          client_id: clientId,
          callback: ({ credential }) => callback.current(credential),
        });
        google.renderButton(holder.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: Math.min(400, holder.current.clientWidth || 280), // Google allows 400 at most
        });
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, [clientId]);

  if (failed)
    return (
      <p className="text-center text-small text-ink-muted">
        Google sign-in didn&apos;t load. Use your email instead.
      </p>
    );
  return <div ref={holder} className="flex min-h-11 justify-center" />;
}
