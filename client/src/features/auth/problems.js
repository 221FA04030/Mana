import { t } from '../../i18n/t.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

/** One check per field, in the server's own words (auth.routes.js); undefined when nothing is wrong. */
const CHECKS = {
  name: ({ name }) => name.trim().length < 2 && t('auth.enterYourName'),
  email: ({ email }) =>
    (!email.trim() && t('auth.enterYourEmail')) || (!EMAIL.test(email.trim()) && t('auth.enterAValidEmail')),
  gender: ({ gender }) => !gender && t('auth.chooseOne'),
  password: ({ password }) => !password && t('auth.enterYourPassword'),
  newPassword: ({ password }) =>
    password.length < MIN_PASSWORD && t('auth.useAtLeastMinPassword', { min_password: MIN_PASSWORD }),
  confirm: ({ password, confirm }) =>
    (!confirm && t('auth.enterThePasswordAgain')) ||
    (confirm !== password && t('auth.thePasswordsAreNotThe')),
  terms: ({ terms }) => !terms && t('auth.agreeWithTheTermsAnd'),
};

/**
 * What can be told is wrong before asking the server, by field, in the order of `names` (the order they are
 * shown). The server checks everything again and has the final say.
 */
export function findProblems(values, names) {
  const found = names.map((name) => [
    name === 'newPassword' ? 'password' : name,
    CHECKS[name](values) || undefined,
  ]);
  return Object.fromEntries(found.filter(([, problem]) => problem));
}
