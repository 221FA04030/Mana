import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { apiGet } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { PostForm } from './PostForm.jsx';
import { t } from '../../i18n/t.js';

function EditForm({ id, user }) {
  const post = useQuery({
    queryKey: ['post', id],
    queryFn: async ({ signal }) => (await apiGet(`/posts/${id}`, { signal })).data,
  });
  return (
    <DetailState
      query={post}
      icon="forum"
      missing={t('community.thisPostIsNoLonger')}
      back={{ to: '/community', label: t('common.goToCommunity') }}
    >
      {(data) =>
        data.canEdit && !data.isHidden ? (
          <PostForm key={data.id} post={data} user={user} />
        ) : (
          <StateCard icon="forum" title={t('community.onlyItsAuthorCanEdit')} />
        )
      }
    </DetailState>
  );
}

export function EditPostPage() {
  const { id } = useParams();
  return (
    <SignedIn
      title={t('community.editPost')}
      icon="forum"
      reason={t('community.signInToEditYour')}
      about={t('community.shareUpdatesNewsEventsOr')}
      photo="gandhi-chowk"
    >
      {(user) => <EditForm id={id} user={user} />}
    </SignedIn>
  );
}
