import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI, SIGNED_OUT } from '../../test/openApp.jsx';

const page = (data, hasMore = false, number = 1) => [200, { data, meta: { page: number, hasMore } }];
const POST = {
  id: 'p1',
  author: { id: 'u2', name: 'Lakshmi Prasanna', avatarUrl: null, role: 'creator' },
  locality: 'Kothapet',
  createdAt: new Date().toISOString(),
  text: 'Badminton on Sunday?',
  imageUrl: null,
  photoCount: 0,
  photos: [],
  likeCount: 3,
  commentCount: 0,
  likedByMe: false,
  canDelete: false,
};
const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };
const postPage = { 'GET /posts/p1': [200, { data: POST }], 'GET /posts/p1/comments?page=1': page([]) };

describe('sending', () => {
  it('sends a post once, however quickly the button is pressed', async () => {
    const { sent } = openApp('/community/new', {
      'POST /posts': [201, { data: { ...POST, isHidden: false } }],
      'GET /posts?author=u2': page([POST]),
      ...postPage,
    });
    const text = await screen.findByLabelText("What's happening?");
    fireEvent.change(text, { target: { value: 'Badminton on Sunday?' } });
    const button = screen.getByRole('button', { name: 'Post' });
    act(() => {
      button.click();
      button.click();
    });
    expect(await screen.findByRole('heading', { name: 'Comments' })).toBeInTheDocument();
    expect(sent('POST', '/posts')).toHaveLength(1);
  });
});

describe('community feed', () => {
  it('loads page by page without repeating a post', async () => {
    const { user } = openApp('/community', {
      'GET /posts?page=1': page([POST], true),
      'GET /posts?page=2': page([POST, { ...POST, id: 'p2', text: 'Second post' }], false, 2),
    });
    await user.click(await screen.findByRole('button', { name: 'Show more' }));
    expect(await screen.findByText('Second post')).toBeInTheDocument();
    expect(screen.getAllByText('Creator')).toHaveLength(2);
    expect(screen.getAllByText(/^Posted by Creator · /)).toHaveLength(2);
    expect(screen.getAllByText('Badminton on Sunday?')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('shows what is trending, and narrows to a topic', async () => {
    const { user, router } = openApp('/community', {
      'GET /posts?page=1': page([POST]),
      'GET /posts?sort=popular&page=1': page([
        { ...POST, id: 'p7', text: 'Kolu dolls wanted', likeCount: 9 },
      ]),
      'GET /posts?topic=question&page=1': page([
        { ...POST, id: 'p9', text: 'Good dentist?', topic: 'question' },
      ]),
    });
    await user.selectOptions(await screen.findByLabelText('Order'), 'popular');
    expect(await screen.findByText('Kolu dolls wanted')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Order'), '');
    await user.click(screen.getByRole('button', { name: 'Questions' }));
    expect(router.state.location.search).toBe('?topic=question');
    expect(await screen.findByText('Good dentist?')).toBeInTheDocument();
    expect(screen.queryByText('Kolu dolls wanted')).not.toBeInTheDocument();
  });

  it("shows the town's events under its Events chip", async () => {
    const { user } = openApp('/community', {
      'GET /posts?page=1': page([POST]),
      'GET /events?page=1': page([
        {
          id: 'e1',
          name: 'Kite festival',
          category: 'festival',
          startsAt: '2030-01-14T04:30:00.000Z',
          endsAt: '2030-01-14T12:30:00.000Z',
          venue: 'Town ground',
          locality: 'Kothapet',
          price: 0,
          imageUrl: null,
        },
      ]),
    });
    await user.click(await screen.findByRole('button', { name: 'Events' }));
    expect(await screen.findByText('Kite festival')).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
  });

  it('likes at once, and takes it back when the server refuses', async () => {
    let refuse;
    const { user } = openApp('/community', {
      ...signedIn,
      'GET /posts?page=1': page([POST]),
      'PUT /posts/p1/like': () =>
        refuse ? [500, { error: { message: 'No' } }] : [200, { data: { likedByMe: true, likeCount: 4 } }],
      'DELETE /posts/p1/like': () => [500, { error: { message: 'No' } }],
    });
    await user.click(await screen.findByRole('button', { name: 'Like, 3 so far' }));
    const liked = await screen.findByRole('button', { name: 'Like, 4 so far', pressed: true });
    await waitFor(() => expect(liked).toBeEnabled());
    refuse = true;
    await user.click(liked);
    await waitFor(() => expect(liked).toBeEnabled());
    expect(liked).toHaveAccessibleName('Like, 4 so far');
  });

  it('sends signed-out people to sign in, and shows them nothing of the post', async () => {
    const { router, sent } = openApp('/posts/p1', { ...SIGNED_OUT, ...postPage });
    await screen.findByRole('heading', { name: 'Welcome Back' });
    expect(router.state.location.pathname + router.state.location.search).toBe('/login?next=%2Fposts%2Fp1');
    expect(sent('GET', '/posts/p1')).toEqual([]);
  });
});

describe('a post', () => {
  it('creates one and opens it', async () => {
    const { user, router, sent } = openApp('/community/new', {
      ...signedIn,
      ...postPage,
      'POST /posts': [201, { data: POST }],
    });
    await user.type(await screen.findByLabelText("What's happening?"), 'Badminton on Sunday?');
    await user.selectOptions(screen.getByLabelText('Locality'), 'Kothapet');
    await user.click(screen.getByRole('button', { name: 'Post' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/posts/p1'));
    expect(sent('POST', '/posts')).toEqual([
      { text: 'Badminton on Sunday?', locality: 'Kothapet', photoIds: [] },
    ]);
  });

  it('adds a comment and empties the box', async () => {
    let comments = [];
    const { user, sent } = openApp('/posts/p1', {
      ...signedIn,
      ...postPage,
      'GET /posts/p1/comments?page=1': () => page(comments),
      'POST /posts/p1/comments': () => {
        comments = [
          { id: 'c1', author: RAVI, createdAt: POST.createdAt, text: 'Count me in', canDelete: true },
        ];
        return [201, { data: comments[0] }];
      },
    });
    const box = await screen.findByLabelText('Write a comment');
    await user.type(box, 'Count me in');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Count me in')).toBeInTheDocument();
    await waitFor(() => expect(box).toHaveValue(''));
    expect(sent('POST', '/posts/p1/comments')).toEqual([{ text: 'Count me in' }]);
  });

  it('edits one, starting from what it says now', async () => {
    const mine = { ...POST, topic: 'question', canEdit: true, canDelete: true };
    const { user, router, sent } = openApp('/posts/p1', {
      ...signedIn,
      ...postPage,
      'GET /posts/p1': [200, { data: mine }],
      'PUT /posts/p1': [200, { data: { ...mine, isEdited: true } }],
    });
    await user.click(await screen.findByRole('link', { name: 'Edit' }));
    const text = await screen.findByLabelText("What's happening?");
    expect(text).toHaveValue('Badminton on Sunday?');
    await user.clear(text);
    await user.type(text, 'Badminton on Monday?');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/posts/p1'));
    expect(sent('PUT', '/posts/p1')).toEqual([
      { text: 'Badminton on Monday?', locality: 'Kothapet', topic: 'question', photoIds: [] },
    ]);
  });

  it('gives nobody else the form to edit it', async () => {
    openApp('/posts/p1/edit', { ...signedIn, ...postPage });
    expect(await screen.findByText('Only its author can edit this post')).toBeInTheDocument();
  });

  it('asks before deleting', async () => {
    const { user, router, sent } = openApp('/posts/p1', {
      ...signedIn,
      ...postPage,
      'GET /posts/p1': [200, { data: { ...POST, canDelete: true } }],
      'GET /posts?page=1': page([]),
      'DELETE /posts/p1': [204],
    });
    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(sent('DELETE', '/posts/p1')).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/community'));
  });

  it('reports to a moderator', async () => {
    const { user, sent } = openApp('/posts/p1', { ...signedIn, ...postPage, 'POST /reports': [204] });
    await user.click(await screen.findByRole('button', { name: 'Report' }));
    await user.selectOptions(screen.getByLabelText("What's wrong?"), 'scam');
    await user.click(screen.getByRole('button', { name: 'Send report' }));
    expect(await screen.findByText(/Thanks/)).toBeInTheDocument();
    expect(sent('POST', '/reports')).toEqual([{ kind: 'post', targetId: 'p1', reason: 'scam' }]);
  });

  it('says so when it is gone', async () => {
    openApp('/posts/p1', { ...postPage, 'GET /posts/p1': [404, { error: { message: 'Gone' } }] });
    expect(await screen.findByText('This post is no longer here')).toBeInTheDocument();
  });
});
