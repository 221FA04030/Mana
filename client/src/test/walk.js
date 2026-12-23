import { screen, waitFor } from '@testing-library/react';

/** Presses a step's button until the form moves on. It ignores a press just after a step has changed. */
export const pressNext = (user, name) =>
  waitFor(
    async () => {
      const button = screen.queryByRole('button', { name });
      if (button) await user.click(button);
      if (screen.queryByRole('button', { name })) throw new Error(`still at ${name}`);
    },
    { timeout: 3000 },
  );
