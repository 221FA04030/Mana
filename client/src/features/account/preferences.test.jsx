import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import te from '../../i18n/te/settings.json';
import { openApp } from '../../test/openApp.jsx';

const root = document.documentElement;

describe('Settings', () => {
  it('shows the app in Telugu at once and remembers it', async () => {
    const { user, router } = openApp('/profile');
    await user.click(await screen.findByRole('button', { name: /^Language\s*English/ }));
    const dialog = within(screen.getByRole('dialog', { name: 'Language' }));
    expect(dialog.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(dialog.getByRole('button', { name: 'తెలుగు' }));

    expect(await screen.findByRole('region', { name: te.title })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    expect(localStorage.getItem('mana.language')).toBe('te');
    expect(router.state.location.pathname).toBe('/profile');

    await user.click(screen.getByRole('button', { name: new RegExp(`^${te.language}`) }));
    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(await screen.findByRole('region', { name: 'Settings' })).toBeInTheDocument();
  });

  it('switches to dark at once, remembers it and shows what is chosen', async () => {
    const { user } = openApp('/profile');
    await user.click(await screen.findByRole('button', { name: /^Appearance\s*System Default/ }));
    await user.click(screen.getByRole('button', { name: 'Dark' }));
    expect(root.dataset.theme).toBe('dark');
    expect(localStorage.getItem('mana.theme')).toBe('dark');
    expect(screen.getByRole('button', { name: /^Appearance\s*Dark/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Appearance\s*Dark/ }));
    await user.click(screen.getByRole('button', { name: 'Light' }));
    await waitFor(() => expect(root.dataset.theme).toBe('light'));
  });
});
