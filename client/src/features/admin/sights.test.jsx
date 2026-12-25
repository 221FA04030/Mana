import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';
import { uploadPhoto } from '../../lib/uploadPhoto.js';
import { ApiError } from '../../lib/api.js';

vi.mock('../../lib/uploadPhoto.js', () => ({ uploadPhoto: vi.fn() }));
beforeAll(() => import('./AdminApp.jsx'), 30_000);
beforeEach(() => {
  uploadPhoto.mockReset().mockResolvedValue('mana/sight/1/new');
  URL.createObjectURL = () => 'blob:chosen';
  URL.revokeObjectURL = () => {};
});

const CHURCH = {
  id: 's1',
  name: 'Tenali Town Church',
  photoId: 'mana/sight/1/church',
  imageUrl: 'https://res.cloudinary.com/demo/church',
  isActive: true,
  createdAt: '2026-12-01T06:00:00.000Z',
};
const ALL = ['view', 'create', 'update', 'delete'].map((action) => `sights.${action}`);
const list = (data) => [200, { data, meta: { page: 1, hasMore: false, total: data.length } }];
const open = (data, extra, permissions = ALL) =>
  openApp('/admin/places', {
    'GET /auth/me': [200, { data: { ...RAVI, role: 'admin', roleName: 'Admin', permissions } }],
    'GET /admin/summary': [200, { data: { waiting: 0, reports: 0, reviewing: 0 } }],
    'GET /admin/sights': list(data),
    ...extra,
  });
const file = new File(['x'], 'church.jpg', { type: 'image/jpeg' });
const dialog = () => screen.findByRole('dialog');
const inDialog = async (role, name) => within(await dialog()).findByRole(role, { name });
const choose = async () =>
  fireEvent.change(within(await dialog()).getByLabelText('Place photo'), { target: { files: [file] } });

describe('Places', () => {
  it('asks for a name and a photo only, and shows them before publishing', async () => {
    const { user, sent } = open([], { 'POST /admin/sights': [201, { data: CHURCH }] });
    expect(await screen.findByText('No places yet')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add Place' }));
    const form = (await dialog()).querySelector('form');
    expect(form.querySelectorAll('input, select, textarea')).toHaveLength(2);

    fireEvent.click(await inDialog('button', 'Publish'));
    expect(await screen.findByText('Enter the place name')).toBeInTheDocument();
    expect(screen.getByText('Add a photo of the place')).toBeInTheDocument();
    expect(uploadPhoto).not.toHaveBeenCalled();

    fireEvent.change(await inDialog('textbox', 'Place name'), { target: { value: ' Town Church ' } });
    await choose();
    await waitFor(() => expect(form.querySelector('img')).toHaveAttribute('src', 'blob:chosen'));
    expect(form).toHaveTextContent('Town ChurchTenali, Andhra Pradesh');
    fireEvent.click(await inDialog('button', 'Publish'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(uploadPhoto).toHaveBeenCalledWith(file, 'sight');
    expect(sent('POST', '/admin/sights')).toEqual([{ name: 'Town Church', photoId: 'mana/sight/1/new' }]);
  });

  it('says when the upload fails, keeps the form, and uploads once when only the saving failed', async () => {
    uploadPhoto.mockRejectedValueOnce(new ApiError('The photo could not be uploaded.', 500));
    let tries = 0;
    const { user, sent } = open([], {
      'POST /admin/sights': () =>
        (tries += 1) === 1 ? [500, { error: { message: 'Not saved' } }] : [201, { data: CHURCH }],
    });
    await user.click(await screen.findByRole('button', { name: 'Add Place' }));
    fireEvent.change(await inDialog('textbox', 'Place name'), { target: { value: 'Church' } });
    await choose();
    fireEvent.click(await inDialog('button', 'Publish'));
    expect(await within(await dialog()).findByText('The photo could not be uploaded.')).toBeInTheDocument();
    expect(sent('POST', '/admin/sights')).toEqual([]);
    fireEvent.click(await inDialog('button', 'Publish'));
    expect(await within(await dialog()).findByText('Not saved')).toBeInTheDocument();
    fireEvent.click(await inDialog('button', 'Publish'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(uploadPhoto).toHaveBeenCalledTimes(2);
  });

  it('edits the name alone, takes one off Home, and deletes one after asking', async () => {
    const { user, sent } = open([CHURCH], {
      'PATCH /admin/sights/s1': [200, { data: CHURCH }],
      'DELETE /admin/sights/s1': [204],
    });
    const card = await screen.findByRole('article', { name: 'Tenali Town Church' });
    await user.click(within(card).getByRole('button', { name: 'Edit' }));
    fireEvent.change(await inDialog('textbox', 'Place name'), { target: { value: 'Town Church' } });
    fireEvent.click(await inDialog('button', 'Save changes'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.click(within(card).getByRole('button', { name: 'Unpublish' }));
    await waitFor(() =>
      expect(sent('PATCH', '/admin/sights/s1')).toEqual([{ name: 'Town Church' }, { isActive: false }]),
    );
    await waitFor(() => expect(within(card).getByRole('button', { name: 'Delete' })).toBeEnabled());
    await user.click(within(card).getByRole('button', { name: 'Delete' }));
    expect(sent('DELETE', '/admin/sights/s1')).toEqual([]);
    fireEvent.click(await inDialog('button', 'Yes, delete'));
    await waitFor(() => expect(sent('DELETE', '/admin/sights/s1')).toHaveLength(1));
  });

  it('shows no buttons to someone who may only look, and nothing to others', async () => {
    open([CHURCH], {}, ['sights.view']);
    const card = await screen.findByRole('article', { name: 'Tenali Town Church' });
    expect(within(card).queryAllByRole('button')).toEqual([]);
    expect(screen.queryByRole('button', { name: 'Add Place' })).not.toBeInTheDocument();
  });

  it('is closed to staff whose role does not include it', async () => {
    const { sent } = open([CHURCH], {}, ['reports.view']);
    expect(await screen.findByText("Your role doesn't include this page")).toBeInTheDocument();
    expect(sent('GET', '/admin/sights')).toEqual([]);
  });
});
