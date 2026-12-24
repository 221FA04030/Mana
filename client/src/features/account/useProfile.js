import { useQuery } from '@tanstack/react-query';
import { apiGet, apiSend } from '../../lib/api.js';
import { uploadPhoto } from '../../lib/uploadPhoto.js';
import { useAccountChange } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

export const saveProfile = (changes) => apiSend('PATCH', '/users/me', changes);

/** Saves a new profile photo, or takes it away when there is no file. */
export const useAvatarChange = () =>
  useAccountChange(
    async (file) => saveProfile({ avatarId: file && (await uploadPhoto(file, 'avatar')) }),
    (_answer, file) => (file ? t('account.photoUpdatedSuccessfully') : t('account.photoRemoved')),
  );

/** How many posts, likes, saved things and comments are the person's own. Read again on each visit. */
export const useActivityCounts = () =>
  useQuery({
    queryKey: ['activity-counts'],
    queryFn: async ({ signal }) => (await apiGet('/users/me/activity', { signal })).data,
    staleTime: 0,
  });
