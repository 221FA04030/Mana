const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

/**
 * What can be told is wrong before asking the server, in the server's own words (auth.routes.js), by field
 * in the order they are shown. The server checks everything again and has the final say.
 */
export function findProblems({ name = '', email, password }, isSignup) {
  const found = {};
  if (isSignup && name.trim().length < 2) found.name = 'Enter your name';
  if (!email.trim()) found.email = 'Enter your email';
  else if (!EMAIL.test(email.trim())) found.email = 'Enter a valid email';
  if (isSignup && password.length < MIN_PASSWORD) found.password = `Use at least ${MIN_PASSWORD} characters`;
  else if (!password) found.password = 'Enter your password';
  return found;
}
