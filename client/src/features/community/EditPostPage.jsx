import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { apiGet } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { PostForm } from './PostForm.jsx';

function EditForm({ id, user }) {
  const post = useQuery({
    queryKey: ['post', id],
    queryFn: async ({ signal }) => (await apiGet(`/posts/${id}`, { signal })).data,
  });
  return (
    <DetailState
      query={post}
      icon="forum"
      missing="This post is no longer here"
      back={{ to: '/community', label: 'Go to Community' }}
    >
      {(data) =>
        data.canEdit && !data.isHidden ? (
          <PostForm key={data.id} post={data} user={user} />
        ) : (
          <StateCard icon="forum" title="Only its author can edit this post" />
        )
      }
    </DetailState>
  );
}

export function EditPostPage() {
  const { id } = useParams();
  return (
    <SignedIn title="Edit post" icon="forum" reason="Sign in to edit your post.">
      {(user) => <EditForm id={id} user={user} />}
    </SignedIn>
  );
}
