import { LISTING_TYPES } from '../config/listingTypes.js';
import { PLACE_TYPES } from '../config/placeTypes.js';
import { CommunityPage } from '../features/community/CommunityPage.jsx';
import { ActivityPage } from '../features/account/ActivityPage.jsx';
import { ProfilePage } from '../features/account/ProfilePage.jsx';
import { AuthPage } from '../features/auth/AuthPage.jsx';
import { NewPostPage } from '../features/community/NewPostPage.jsx';
import { PostPage } from '../features/community/PostPage.jsx';
import { ExplorePage } from '../features/explore/ExplorePage.jsx';
import { HomePage } from '../features/home/HomePage.jsx';
import { BrowsePage } from '../features/listings/BrowsePage.jsx';
import { EditListingPage, NewListingPage } from '../features/listings/ListingFormPage.jsx';
import { ListingPage } from '../features/listings/ListingPage.jsx';
import { PersonPage } from '../features/people/PersonPage.jsx';
import { EditPlacePage, NewPlacePage } from '../features/places/PlaceFormPage.jsx';
import { PlacePage } from '../features/places/PlacePage.jsx';
import { PlacesPage } from '../features/places/PlacesPage.jsx';
import { WaitingPage } from '../features/places/WaitingPage.jsx';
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
      { path: 'community/new', element: <NewPostPage /> },
      { path: 'posts/:id', element: <PostPage /> },
      { path: 'people/:id', element: <PersonPage /> },
      ...Object.entries(LISTING_TYPES).map(([key, { path }]) => ({
        path: path.slice(1),
        element: <BrowsePage key={key} typeKey={key} />,
      })),
      { path: 'listings/new', element: <NewListingPage /> },
      { path: 'listings/:id', element: <ListingPage /> },
      { path: 'listings/:id/edit', element: <EditListingPage /> },
      ...Object.entries(PLACE_TYPES).map(([key, { path }]) => ({
        path: path.slice(1),
        element: <PlacesPage key={key} typeKey={key} />,
      })),
      { path: 'places/new', element: <NewPlacePage /> },
      { path: 'places/:id', element: <PlacePage /> },
      { path: 'places/:id/edit', element: <EditPlacePage /> },
      { path: 'review', element: <WaitingPage /> },
      { path: 'explore', element: <ExplorePage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'activity', element: <ActivityPage /> },
      { path: 'profile', element: <ProfilePage /> },
      { path: 'login', element: <AuthPage key="login" mode="login" /> },
      { path: 'signup', element: <AuthPage key="signup" mode="signup" /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
