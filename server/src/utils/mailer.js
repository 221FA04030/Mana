const TIMEOUT_MS = 15_000;

/**
 * Sends email through Brevo's web API: hosts such as Render's free plan block the usual mail ports.
 * Undefined when it is not set up. `mail` is config.mail.
 */
export function createMailer(mail) {
  if (!mail) return undefined;
  return async ({ to, subject, text, html }) => {
    const answer = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': mail.apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'ManaTenali', email: mail.from },
        to: [to],
        subject,
        textContent: text,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!answer.ok) {
      const { code = 'unknown' } = await answer.json().catch(() => ({}));
      throw new Error(`The email service answered ${answer.status} (${code})`);
    }
  };
}
