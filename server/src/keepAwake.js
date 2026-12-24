const EVERY = 10 * 60 * 1000; // a free Render service sleeps after 15 minutes without a visit

/**
 * Asks for this server's own public address now and then, which the host counts as a visit, so nobody has to wait
 * for it to wake up. It cannot wake a server that already sleeps. Without a public address it does nothing.
 */
export function keepAwake(publicUrl) {
  if (!publicUrl) return undefined;
  const url = new URL('/api/v1/health', publicUrl);
  const visit = async () => {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      await response.body?.cancel();
    } catch (err) {
      console.error(`Keep-awake visit failed: ${err.message}`);
    }
  };
  const timer = setInterval(visit, EVERY);
  timer.unref();
  return timer;
}
