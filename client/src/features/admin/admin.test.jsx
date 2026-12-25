import { screen, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';

// The admin area is a chunk of its own; loading it the first time takes longer than a test waits.
beforeAll(() => import('./AdminApp.jsx'), 30_000);

const staff = (permissions, role = 'moderator', roleName = 'Moderator') => ({
  'GET /auth/me': [200, { data: { ...RAVI, role, roleName, permissions } }],
  'GET /admin/summary': [200, { data: { waiting: 2, reports: 1, reviewing: 0 } }],
});
const meta = { page: 1, hasMore: false, total: 1 };
const KIRAN = {
  id: 'u2',
  name: 'Kiran',
  email: 'kiran@example.com',
  avatarUrl: null,
  role: 'user',
  roleName: null,
  status: 'active',
  isVerified: false,
  emailVerified: true,
  locality: null,
  createdAt: '2026-10-01T06:00:00.000Z',
  lastActiveAt: null,
  isOnline: false,
  postCount: 3,
};
const NOTHING = { update: false, verify: false, suspend: false, delete: false, assign: false };
const person = (extra) => [
  200,
  {
    data: {
      ...KIRAN,
      lastLoginAt: null,
      suspension: null,
      devices: 1,
      activeDays: [],
      counts: { post: 3, listing: 0, place: 0, event: 0, promotion: 0, comment: 1 },
      may: NOTHING,
      ...extra,
    },
  },
];
const menu = () => screen.findAllByRole('navigation', { name: 'Admin', hidden: true });

describe('who sees what', () => {
  it('keeps members out, and asks the API for nothing', async () => {
    const { sent } = openApp('/admin/users');
    expect(await screen.findByText('This page is for administrators')).toBeInTheDocument();
    expect(sent('GET', '/admin/users')).toEqual([]);
  });

  it('shows only the menu items a role includes, and explains a page it does not', async () => {
    openApp('/admin/users', staff(['community.view', 'reports.view']));
    expect(await screen.findByText("Your role doesn't include this page")).toBeInTheDocument();
    const [bar] = await menu();
    const names = within(bar)
      .getAllByRole('link', { hidden: true })
      .map((link) => link.textContent);
    expect(names.join()).toMatch(/Dashboard.*Community.*Reports1 waiting.*Content Moderation/);
    expect(names.join()).not.toMatch(/Users|Roles|Settings|Audit|Hotels/);
  });

  it('leads old addresses to the new pages', async () => {
    const { router } = openApp('/reports', staff(['community.view']));
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/reports'));
  });
});

describe('dashboard', () => {
  it('shows real numbers, compares them, and says what nobody counted', async () => {
    openApp('/admin', {
      ...staff(['users.view', 'hotels.view']),
      'GET /admin/overview': [
        200,
        {
          data: {
            cards: [
              { key: 'users', value: 1200, added: 30, previous: 20 },
              { key: 'activeToday', value: 14, previous: null, online: 3 },
              { key: 'hotels', value: 5, added: 0, previous: 0 },
            ],
            trackedSince: '2026-12-20',
          },
        },
      ],
    });
    const users = await screen.findByRole('link', { name: /Total users/ });
    expect(users).toHaveTextContent('1,200');
    expect(users).toHaveTextContent('Up 50%');
    expect(users).toHaveAttribute('href', '/admin/users');
    const active = screen.getByRole('link', { name: /Active today/ });
    expect(active).toHaveTextContent('3 online now');
    expect(active).toHaveTextContent('Nothing earlier to compare with yet');
    expect(screen.getByRole('link', { name: /^Hotels.*No change/ })).toBeInTheDocument();
    expect(screen.getByText(/counted since 20 Dec 2026/)).toBeInTheDocument();
  });
});

describe('analytics', () => {
  it('draws what is known and names every feature, the home page too', async () => {
    const names =
      'registrations active logins searches views posts comments listings places jobs events offers reports moderation';
    const series = Object.fromEntries(names.split(' ').map((name) => [name, [null, 2]]));
    const rankings = {
      features: [{ module: 'home', count: 9 }],
      added: [{ module: 'bikes', count: 1 }],
      businesses: [],
      listings: [],
      people: null,
    };
    const data = {
      labels: ['2026-12-21', '2026-12-22'],
      series,
      months: [{ label: '2026-12', count: 2 }],
      rankings,
      first: '2026-12-21',
      last: '2026-12-22',
      trackedSince: '2026-12-22',
    };
    openApp('/admin/analytics', { ...staff(['analytics.view']), 'GET /admin/analytics': [200, { data }] });
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(screen.queryByText('Most active users')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Download CSV' })).not.toBeInTheDocument();
  });
});

describe('people', () => {
  it('filters through the address and links to each person', async () => {
    const list = [200, { data: [KIRAN], meta }];
    const { user, router } = openApp('/admin/users', {
      ...staff(['users.view']),
      'GET /admin/users': list,
      'GET /admin/users?status=suspended': [200, { data: [], meta: { ...meta, total: 0 } }],
    });
    expect((await screen.findAllByRole('link', { name: 'Kiran' }))[0]).toHaveAttribute(
      'href',
      '/admin/users/u2',
    );
    await user.selectOptions(screen.getByLabelText('Status'), 'suspended');
    expect(await screen.findByText('Nobody matches this')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?status=suspended');
  });

  it('offers no change the API would refuse', async () => {
    openApp('/admin/users/u2', {
      ...staff(['users.view', 'users.suspend']),
      'GET /admin/users/u2': person(),
      'GET /admin/users/u2/history': [200, { data: [] }],
      'GET /admin/users/u2/role-history': [200, { data: [] }],
    });
    expect(await screen.findByText(/can look at this account but not change it/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Suspend' })).not.toBeInTheDocument();
  });

  it('asks for the password again when the API wants it, then goes on', async () => {
    let isConfirmed = false;
    const { user, sent } = openApp('/admin/users/u2', {
      ...staff(['users.view', 'users.suspend']),
      'GET /admin/users/u2': person({ may: { ...NOTHING, suspend: true } }),
      'GET /admin/users/u2/history': [200, { data: [] }],
      'GET /admin/users/u2/role-history': [200, { data: [] }],
      'POST /admin/users/u2/suspend': () =>
        isConfirmed ? [204] : [403, { error: { code: 'confirm_needed', message: 'Confirm your password.' } }],
      'POST /auth/confirm': () => {
        isConfirmed = true;
        return [204];
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Suspend' }));
    await user.type(screen.getByLabelText('Reason'), 'Spam posts');
    await user.click(
      within(screen.getByRole('dialog', { name: /Suspend Kiran/ })).getByRole('button', { name: 'Suspend' }),
    );
    await user.type(await screen.findByLabelText('Your password'), 'my password');
    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(screen.queryByLabelText('Reason')).not.toBeInTheDocument());
    expect(sent('POST', '/auth/confirm')).toEqual([{ password: 'my password' }]);
    expect(sent('POST', '/admin/users/u2/suspend')).toEqual([
      { reason: 'Spam posts' },
      { reason: 'Spam posts' },
    ]);
  });

  it('deletes only after the email is typed', async () => {
    const { user, router, sent } = openApp('/admin/users/u2', {
      ...staff(['users.view', 'users.delete']),
      'GET /admin/users/u2': person({ may: { ...NOTHING, delete: true } }),
      'GET /admin/users/u2/history': [200, { data: [] }],
      'GET /admin/users/u2/role-history': [200, { data: [] }],
      'GET /admin/users': [200, { data: [], meta: { ...meta, total: 0 } }],
      'DELETE /admin/users/u2': [204],
    });
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    const confirm = screen.getByRole('button', { name: 'Delete account' });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText('Reason'), 'Asked us');
    await user.type(screen.getByLabelText('Type kiran@example.com to confirm'), 'kiran@example.com');
    await user.click(confirm);
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/users'));
    expect(sent('DELETE', '/admin/users/u2')).toEqual([{ email: 'kiran@example.com', note: 'Asked us' }]);
  });
});

describe('roles', () => {
  it('asks before a role is given, and shows who gave the ones before', async () => {
    const { user, sent } = openApp('/admin/users/u2', {
      ...staff(['users.view', 'roles.assign']),
      'GET /admin/users/u2': person({ may: { ...NOTHING, assign: true } }),
      'GET /admin/users/u2/history': [200, { data: [] }],
      'GET /admin/users/u2/role-history': [
        200,
        { data: [{ id: 'h1', by: 'Boss', from: 'creator', to: 'user', note: null, at: KIRAN.createdAt }] },
      ],
      'PUT /admin/users/u2/role': [204],
    });
    expect(await screen.findByText('Creator → Member')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove role' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Change role' }));
    await user.selectOptions(screen.getByLabelText('Role'), 'trusted');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByRole('heading', { name: 'Make Kiran Trusted Contributor?' })).toBeInTheDocument();
    expect(sent('PUT', '/admin/users/u2/role')).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Save role' }));
    await waitFor(() => expect(sent('PUT', '/admin/users/u2/role')).toEqual([{ role: 'trusted' }]));
  });

  const groups = {
    bikes: { label: 'Bike Rentals', actions: ['view', 'approve'] },
    users: { label: 'Users', actions: ['view'] },
  };
  it('adds "view" with any other permission, and offers nothing beyond one’s own', async () => {
    const mine = ['roles.view', 'roles.create', 'bikes.view', 'bikes.approve'];
    const { user, sent } = openApp('/admin/roles/new', {
      ...staff(mine),
      'GET /admin/roles': [200, { data: { roles: [], groups } }],
      'POST /admin/roles': [201, { data: {} }],
    });
    await user.type(await screen.findByLabelText('Name'), 'Bike desk');
    await user.click(screen.getByLabelText('Bike Rentals: Approve and hide'));
    expect(screen.getByLabelText('Bike Rentals: View')).toBeChecked();
    expect(screen.getByLabelText('Users: View')).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Create role' }));
    await waitFor(() =>
      expect(sent('POST', '/admin/roles')).toEqual([
        { name: 'Bike desk', description: '', permissions: ['bikes.approve', 'bikes.view'] },
      ]),
    );
  });
});

describe('content', () => {
  const BIKE = {
    id: 'b1',
    kind: 'listing',
    module: 'bikes',
    name: 'Activa',
    imageUrl: null,
    status: 'pending',
    isEnded: false,
    locality: 'Kothapet',
    price: 400,
    available: true,
    likeCount: null,
    commentCount: null,
    createdAt: '2026-12-20T06:00:00.000Z',
    updatedAt: '2026-12-20T06:00:00.000Z',
    owner: { id: 'u2', name: 'Kiran' },
    reportCount: 0,
    fields: {
      title: 'Activa',
      description: null,
      price: 400,
      locality: 'Kothapet',
      address: null,
      phone: '+919876543210',
      available: true,
    },
    type: 'bike',
    photos: [],
    version: '2026-12-20T06:00:00.000Z',
    reviewNote: null,
    viewCount: 4,
    copies: [],
    notes: [],
    history: [],
    may: { update: true, delete: false, approve: true },
  };
  const mine = staff(['bikes.view', 'bikes.approve', 'bikes.update']);

  it('approves the version that was seen, and sends back with a reason', async () => {
    const { user, sent } = openApp('/admin/bikes/b1', {
      ...mine,
      'GET /admin/content/bikes/b1': [200, { data: BIKE }],
      'POST /admin/content/bikes/b1/status': [204],
    });
    await user.click(await screen.findByRole('button', { name: 'Approve' }));
    await user.click(await screen.findByRole('button', { name: 'Ask for changes' }));
    await user.type(screen.getByLabelText('Reason for the owner'), 'Add a photo');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Ask for changes' }));
    await waitFor(() =>
      expect(sent('POST', '/admin/content/bikes/b1/status')).toEqual([
        { step: 'approve', version: BIKE.version },
        { step: 'reject', note: 'Add a photo' },
      ]),
    );
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('edits with the module’s own boxes', async () => {
    const { user, router, sent } = openApp('/admin/bikes/b1/edit', {
      ...mine,
      'GET /admin/content/bikes/b1': [200, { data: BIKE }],
      'PUT /admin/content/bikes/b1': [204],
    });
    const price = await screen.findByLabelText('Rent per day (₹)');
    await user.clear(price);
    await user.type(price, '450');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/bikes/b1'));
    expect(sent('PUT', '/admin/content/bikes/b1')).toEqual([
      {
        version: BIKE.version,
        item: {
          title: 'Activa',
          price: 450,
          available: true,
          locality: 'Kothapet',
          phone: '+919876543210',
          photoIds: [],
        },
      },
    ]);
  });
});

describe('announcements', () => {
  it('says how many people it reaches before anything is sent', async () => {
    const draft = {
      id: 'a1',
      title: 'Water cut',
      body: 'On Sunday',
      type: 'service',
      priority: 'normal',
      photos: [],
      actionText: null,
      actionUrl: null,
      isArchived: false,
      sentBy: null,
      delivery: null,
      audience: { kind: 'locality', role: null, locality: 'Kothapet', userIds: [] },
      status: 'draft',
      createdBy: 'Boss',
      createdAt: '2026-12-20T06:00:00.000Z',
      sentAt: null,
      recipients: 0,
      read: 0,
    };
    const { user, sent } = openApp('/admin/announcements', {
      ...staff(['announcements.view', 'announcements.send']),
      'GET /admin/announcements': [200, { data: [draft], meta: { ...meta, mostPerDay: 5 } }],
      'POST /admin/announcements/reach': [200, { data: { count: 42 } }],
      'POST /admin/announcements/a1/send': [200, { data: draft }],
    });
    await user.click(await screen.findByRole('button', { name: 'Send' }));
    expect(await screen.findByText('It goes to 42 people.')).toBeInTheDocument();
    expect(sent('POST', '/admin/announcements/a1/send')).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Send now' }));
    await waitFor(() => expect(sent('POST', '/admin/announcements/a1/send')).toHaveLength(1));
    expect(sent('POST', '/admin/announcements/reach')).toEqual([
      { audience: { kind: 'locality', locality: 'Kothapet' } },
    ]);
  });
});

describe('settings', () => {
  it('sends only what changed, and asks before shutting members out', async () => {
    const values = {
      features: { bikes: true },
      uploads: true,
      announcements: true,
      reviewListings: false,
      registration: true,
      maintenance: false,
      maintenanceMessage: null,
      confirmMinutes: 30,
    };
    const data = { values, protected: [], mayUpdate: true, mayUpdateProtected: true, updatedAt: null };
    const { user, sent } = openApp('/admin/settings', {
      ...staff(['settings.view', 'settings.update'], 'super_admin', 'Super Admin'),
      'GET /admin/settings': [200, { data }],
      'PATCH /admin/settings': [200, { data }],
    });
    await user.click(await screen.findByRole('switch', { name: /^Bike Rentals/ }));
    await user.click(screen.getByRole('switch', { name: /^Maintenance/ }));
    await user.click(screen.getByRole('button', { name: 'Save settings' }));
    expect(sent('PATCH', '/admin/settings')).toEqual([]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Save settings' }));
    await waitFor(() =>
      expect(sent('PATCH', '/admin/settings')).toEqual([{ maintenance: true, features: { bikes: false } }]),
    );
  });
});

describe('members and the settings', () => {
  const options = (extra) => ({
    'GET /auth/options': [200, { data: { googleClientId: null, uploads: true, sample: false, ...extra } }],
  });
  it('see a message during maintenance, while staff go on', async () => {
    openApp('/explore', options({ maintenance: 'Back at 6 PM' }));
    expect(await screen.findByText('Back at 6 PM')).toBeInTheDocument();
  });
  it('do not see a switched-off section', async () => {
    openApp('/explore', options({ switchedOff: ['hotels', 'bikes'] }));
    expect((await screen.findAllByRole('link', { name: /^Rentals/ })).length).toBeGreaterThan(0); // cars are on
    await waitFor(() => expect(screen.queryByRole('link', { name: /^Hotels/ })).not.toBeInTheDocument());
  });
  it('do not see Rentals once both bikes and cars are off', async () => {
    openApp('/explore', options({ switchedOff: ['bikes', 'cars'] }));
    expect((await screen.findAllByRole('link', { name: /^Hotels/ })).length).toBeGreaterThan(0);
    await waitFor(() => expect(screen.queryByRole('link', { name: /^Rentals/ })).not.toBeInTheDocument());
  });
  it('read announcements in their notifications', async () => {
    const news = {
      id: 'n1',
      type: 'announcement',
      kind: 'announcement',
      targetId: 'a1',
      reason: 'new',
      title: 'Water cut',
      message: 'On Sunday',
      priority: 'urgent',
      startsAt: null,
      canOpen: true,
      at: new Date().toISOString(),
      isNew: false,
    };
    openApp('/notifications', { 'GET /notifications?page=1': [200, { data: [news], meta }] });
    expect(await screen.findByText('Water cut')).toBeInTheDocument();
    expect(screen.getByText('On Sunday')).toBeInTheDocument();
  });
});

describe('events and promotions', () => {
  const ROW = {
    id: 'e1',
    module: 'events',
    kind: 'event',
    name: 'Village fair',
    imageUrl: null,
    status: 'approved',
    isEnded: false,
    placement: null,
    isFeatured: false,
    carouselPriority: 0,
    carouselFrom: null,
    carouselUntil: null,
    startsAt: '2026-10-01T06:00:00.000Z',
    endsAt: '2099-10-03T06:00:00.000Z',
    createdAt: '2026-10-01T06:00:00.000Z',
    updatedAt: '2026-10-01T06:00:00.000Z',
    owner: { id: 'u2', name: 'Kiran' },
    reportCount: 0,
  };
  const ALL = ['events.view', 'offers.view', 'events.create', 'events.approve'];

  it('has the seven tabs, and leads the old event list there with its filters', async () => {
    const { router } = openApp('/admin/events?status=live', {
      ...staff(ALL),
      'GET /admin/promotions?status=live&tab=events': [200, { data: [ROW], meta }],
    });
    const [open] = await screen.findAllByRole('link', { name: 'Open Village fair' });
    expect(open).toHaveAttribute('href', '/admin/events/e1');
    expect(router.state.location.pathname).toBe('/admin/promotions');
    const tabs = within(screen.getByRole('navigation', { name: 'Events & Promotions' }));
    expect(tabs.getAllByRole('link').map((a) => a.textContent)).toEqual([
      'All',
      'Events',
      'Offers',
      'Advertisements',
      'Pending Approval',
      'Featured',
      'Expired',
    ]);
    expect(tabs.getByRole('link', { name: 'Events' })).toHaveAttribute('aria-current', 'page');
  });

  it('offers to create only what the role allows', async () => {
    openApp('/admin/promotions/new', staff(ALL));
    expect(await screen.findByRole('link', { name: /Post an Event/ })).toHaveAttribute(
      'href',
      '/admin/events/new',
    );
    expect(screen.queryByRole('link', { name: /Publish an Offer/ })).not.toBeInTheDocument();
  });

  it('features an item and sets its priority and days', async () => {
    const { user, sent } = openApp('/admin/events/e1', {
      ...staff(ALL),
      'GET /admin/content/events/e1': [
        200,
        {
          data: {
            ...ROW,
            fields: { name: 'Village fair' },
            photos: [],
            version: ROW.updatedAt,
            reviewNote: null,
            viewCount: 0,
            likeCount: null,
            commentCount: null,
            copies: [],
            notes: [],
            history: [],
            may: { update: false, delete: false, approve: true },
          },
        },
      ],
      'PUT /admin/content/events/e1/carousel': [204],
    });
    const panel = within(await screen.findByRole('region', { name: 'Homepage carousel' }));
    expect(panel.getByText('Not shown now. It has no photo.')).toBeInTheDocument();
    await user.selectOptions(panel.getByLabelText('Featured'), 'true');
    await user.clear(panel.getByLabelText('Priority'));
    await user.type(panel.getByLabelText('Priority'), '80');
    await user.click(panel.getByRole('button', { name: 'Save carousel settings' }));
    await waitFor(() =>
      expect(sent('PUT', '/admin/content/events/e1/carousel')).toEqual([
        { isFeatured: true, carouselPriority: 80, carouselFrom: null, carouselUntil: null },
      ]),
    );
  });
});
