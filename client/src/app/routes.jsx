import { CommunityPage } from '../features/community/CommunityPage.jsx';
import { ActivityPage, ProfilePage } from '../features/account/AccountPages.jsx';
import { ExplorePage } from '../features/explore/ExplorePage.jsx';
import { HomePage } from '../features/home/HomePage.jsx';
import { SearchPage } from '../features/search/SearchPage.jsx';
import { CrashPage, NotFoundPage } from './ErrorPages.jsx';
import { Layout } from './Layout.jsx';

export const routes = [
  {
    element: <Layout />,
    errorElement: <CrashPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'community', element: <CommunityPage /> },
      { path: 'explore', element: <ExplorePage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'activity', element: <ActivityPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
