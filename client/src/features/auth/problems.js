const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

/** One check per field, in the server's own words (auth.routes.js); undefined when nothing is wrong. */
const CHECKS = {
  name: ({ name }) => name.trim().length < 2 && 'Enter your name',
  email: ({ email }) =>
    (!email.trim() && 'Enter your email') || (!EMAIL.test(email.trim()) && 'Enter a valid email'),
  gender: ({ gender }) => !gender && 'Choose one',
  password: ({ password }) => !password && 'Enter your password',
  newPassword: ({ password }) => password.length < MIN_PASSWORD && `Use at least ${MIN_PASSWORD} characters`,
  confirm: ({ password, confirm }) =>
    (!confirm && 'Enter the password again') || (confirm !== password && 'The passwords are not the same'),
  terms: ({ terms }) => !terms && 'Agree with the Terms & Conditions to continue',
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
