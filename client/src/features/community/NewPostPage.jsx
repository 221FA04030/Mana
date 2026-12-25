import { SignedIn } from '../account/SignedIn.jsx';
import { PostForm } from './PostForm.jsx';
import { t } from '../../i18n/t.js';

export function NewPostPage() {
  return (
    <SignedIn
      title={t('common.createPost')}
      icon="forum"
      reason={t('community.signInToPostIn')}
      about={t('community.shareUpdatesNewsEventsOr')}
      photo="gandhi-chowk"
    >
      {(user) => <PostForm user={user} />}
    </SignedIn>
  );
}
