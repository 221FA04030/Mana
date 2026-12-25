import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { setLanguage } from '../i18n/t.js';
import { setTheme } from '../lib/theme.js';

// Tests have no server to stay connected to.
vi.mock('socket.io-client', () => ({ io: () => ({ on() {}, connect() {}, disconnect() {} }) }));

configure({ asyncUtilTimeout: 5000 }); // a page's file loads when a test first opens it

window.scrollTo = vi.fn(async () => {});

afterEach(async () => {
  cleanup();
  await setLanguage('en');
  setTheme('system');
  localStorage.clear();
  vi.unstubAllGlobals();
});

// jsdom has no modal dialogs; these two lines are all the locality picker needs.
window.HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.open = true;
};
window.HTMLDialogElement.prototype.close ??= function close() {
  this.open = false;
};
