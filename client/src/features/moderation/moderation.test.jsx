import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';

const STAFF = {
  'GET /auth/me': [200, { data: { ...RAVI, role: 'moderator', permissions: ['community.moderate'] } }],
};
const POST = {
  id: 'p1',
  author: { id: 'u2', name: 'Kiran', avatarUrl: null },
  text: 'Free money',
  createdAt: new Date().toISOString(),
  photos: [],
  likeCount: 0,
  commentCount: 0,
  likedByMe: false,
  canDelete: true,
};
describe('a hidden post', () => {
  it('lets an admin bring it back, without likes or comments meanwhile', async () => {
    const { user, sent } = openApp('/posts/p1', {
      ...STAFF,
      'GET /posts/p1': [200, { data: { ...POST, isHidden: true } }],
      'POST /moderation/post/p1/restore': [204],
    });
    await user.click(await screen.findByRole('button', { name: 'Bring it back' }));
    await waitFor(() => expect(sent('POST', '/moderation/post/p1/restore')).toHaveLength(1));
    expect(screen.queryByRole('button', { name: /^Like/ })).not.toBeInTheDocument();
  });
});

describe('an ordinary member', () => {
  it('sees no staff tools, whatever their role is called', async () => {
    openApp('/posts/p1', {
      'GET /auth/me': [200, { data: { ...RAVI, role: 'admin', permissions: [] } }],
      'GET /posts/p1': [200, { data: { ...POST, canDelete: false } }],
      'GET /posts/p1/comments?page=1': [200, { data: [], meta: { page: 1, hasMore: false } }],
    });
    expect(await screen.findByText('Free money')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Hide it' })).not.toBeInTheDocument();
  });
});
