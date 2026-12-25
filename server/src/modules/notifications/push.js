const MOST_AT_ONCE = 500; // Firebase's limit for one call
const RETRY_AFTER_MS = [1000, 4000];

const GONE = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/mismatched-credential', // a token of another Firebase project
]);
const PASSING = /server-unavailable|internal-error|rate-exceeded|quota|unknown-error|network|timeout/;
/** It may have gone out or not. */
const UNCLEAR = /unknown-error|network|timeout/;

const MOST_LOGGED = 20;
/** Firebase's message ids and refusals, for the log. A device is named by the end of its token only. */
function logAnswers(messages, responses) {
  responses.slice(0, MOST_LOGGED).forEach(({ success, messageId, error }, n) => {
    const device = `device …${messages[n].token.slice(-6)}`;
    if (success) console.log(`Push accepted by Firebase for ${device}: ${messageId}`);
    else console.warn(`Push refused by Firebase for ${device}: ${error?.code ?? 'unknown-error'}`);
  });
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends through Firebase Cloud Messaging, or is null when Firebase is not set up. `send(messages)` answers for each
 * message: 'accepted' (Firebase took it, which does not say it arrived), 'gone' (forget the token), 'failed' or
 * 'unknown'. Trying again is safe: every message has a tag, so a second copy takes the place of the first.
 */
export function createPush(firebase) {
  if (!firebase) return null;
  let messaging;
  let credential;
  async function connect() {
    const [{ cert, initializeApp }, { getMessaging }] = await Promise.all([
      import('firebase-admin/app'),
      import('firebase-admin/messaging'),
    ]);
    credential = cert(firebase.serviceAccount);
    return getMessaging(initializeApp({ credential }, 'mana-push'));
  }

  async function sendSome(messages) {
    messaging ??= connect();
    const client = await messaging;
    const results = messages.map(() => 'unknown');
    let left = messages.map((_, i) => i);
    for (let attempt = 0; left.length; attempt += 1) {
      let codes;
      try {
        const batch = left.map((i) => messages[i]);
        const { responses } = await client.sendEach(batch);
        logAnswers(batch, responses);
        codes = responses.map(({ success, error }) => (success ? null : (error?.code ?? 'unknown-error')));
      } catch (err) {
        console.error('Push messages not sent:', err.message);
        codes = left.map(() => 'network');
      }
      const again = [];
      left.forEach((i, n) => {
        const code = codes[n];
        if (!code) results[i] = 'accepted';
        else if (GONE.has(code)) results[i] = 'gone';
        else {
          results[i] = UNCLEAR.test(code) ? 'unknown' : 'failed';
          if (PASSING.test(code)) again.push(i);
        }
      });
      if (attempt >= RETRY_AFTER_MS.length) break;
      left = again;
      if (left.length) await wait(RETRY_AFTER_MS[attempt]);
    }
    return results;
  }

  return {
    /** Signs in to Firebase once and says in the log how that went, so that a wrong key shows before it is needed. */
    async check() {
      const project = firebase.serviceAccount.project_id;
      try {
        messaging ??= connect();
        await messaging;
        await credential.getAccessToken();
        console.log(`Push notifications: ready, Firebase project ${project}`);
      } catch (err) {
        console.error(`Push notifications: Firebase refused the key of project ${project}:`, err.message);
      }
    },
    async send(messages) {
      const results = [];
      for (let i = 0; i < messages.length; i += MOST_AT_ONCE)
        results.push(...(await sendSome(messages.slice(i, i + MOST_AT_ONCE))));
      return results;
    },
  };
}
