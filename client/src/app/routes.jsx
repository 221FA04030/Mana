import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '../components/Skeleton.jsx';
import { LISTING_TYPES } from '../config/listingTypes.js';
import { isRental } from '../config/rentals.js';
import { PLACE_TYPES } from '../config/placeTypes.js';
import { AboutPage } from '../features/about/AboutPage.jsx';
import { HelpPage } from '../features/about/HelpPage.jsx';
import { CommunityPage } from '../features/community/CommunityPage.jsx';
import { ActivityPage } from '../features/account/ActivityPage.jsx';
import { EditProfilePage } from '../features/account/EditProfilePage.jsx';
import { PermissionsPage } from '../features/account/PermissionsPage.jsx';
import { ProfilePage } from '../features/account/ProfilePage.jsx';
import { SecurityPage } from '../features/account/SecurityPage.jsx';
import { AuthLayout } from '../features/auth/AuthLayout.jsx';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage.jsx';
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage.jsx';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { RegisterPage } from '../features/auth/RegisterPage.jsx';
import { RequireAuth } from '../features/auth/RequireAuth.jsx';
import { NewPostPage } from '../features/community/NewPostPage.jsx';
import { PostPage } from '../features/community/PostPage.jsx';
import { PhotoCreditsPage } from '../features/credits/PhotoCreditsPage.jsx';
import { EditEventPage, NewEventPage } from '../features/events/EventFormPage.jsx';
import { EventPage } from '../features/events/EventPage.jsx';
import { EventsPage } from '../features/events/EventsPage.jsx';
import { ExplorePage } from '../features/explore/ExplorePage.jsx';
import { HomePage } from '../features/home/HomePage.jsx';
import { HousesPage } from '../features/listings/HousesPage.jsx';
import { EditListingPage, NewListingPage } from '../features/listings/ListingFormPage.jsx';
import { ListingPage } from '../features/listings/ListingPage.jsx';
import { MarketPage } from '../features/listings/MarketPage.jsx';
import { NewRentalPage, OldRentalPath, RentalsPage } from '../features/listings/RentalsPage.jsx';
import { NotificationsPage } from '../features/notifications/NotificationsPage.jsx';
import { EditOfferPage, NewAdPage, NewOfferPage } from '../features/offers/OfferFormPage.jsx';
import { OfferPage } from '../features/offers/OfferPage.jsx';
import { AdsPage, OffersPage } from '../features/offers/OffersPage.jsx';
import { PersonPage } from '../features/people/PersonPage.jsx';
import { EditPlacePage, NewPlacePage } from '../features/places/PlaceFormPage.jsx';
import { PlacePage } from '../features/places/PlacePage.jsx';
import { PlacesPage } from '../features/places/PlacesPage.jsx';
import { CreatePromotionPage } from '../features/promotions/CreatePromotionPage.jsx';
import { PromotionsPage } from '../features/promotions/PromotionsPage.jsx';
import { SearchPage } from '../features/search/SearchPage.jsx';
import { SubmissionPage } from '../features/submissions/SubmissionPage.jsx';
import { CrashPage, NotFoundPage } from './ErrorPages.jsx';
import { Layout } from './Layout.jsx';

const AdminApp = lazy(() => import('../features/admin/AdminApp.jsx'));
const admin = (
  <Suspense fallback={<Skeleton className="h-dvh" />}>
    <AdminApp />
  </Suspense>
);

/** Signing in, up and getting back in: the only pages anyone not signed in can open. */
const authPages = [
  { path: 'login', element: <LoginPage /> },
  { path: 'signup', element: <RegisterPage /> },
  { path: 'forgot-password', element: <ForgotPasswordPage /> },
  { path: 'reset-password', element: <ResetPasswordPage /> },
];

/** Only these have the shared header: Home, and Search, whose words are typed in it. See Layout. */
const withSiteHeader = { top: 'site' };

/**
 * Everything else is for signed-in members: RequireAuth sends anyone else to /login and back. A page starts with its
 * own heading and way back unless its `handle` says otherwise.
 */
const memberPages = [
  { index: true, element: <HomePage />, handle: withSiteHeader },
  { path: 'community', element: <CommunityPage /> },
  { path: 'community/new', element: <NewPostPage /> },
  { path: 'posts/:id', element: <PostPage /> },
  { path: 'people/:id', element: <PersonPage /> },
  ...Object.entries(LISTING_TYPES)
    .filter(([key]) => !isRental(key))
    .map(([key, { path }]) => ({
      path: path.slice(1),
      element: key === 'product' ? <MarketPage /> : <HousesPage />,
    })),
  { path: 'rentals', element: <RentalsPage />, handle: { top: 'bleed' } },
  { path: 'rentals/new', element: <NewRentalPage /> },
  { path: 'bikes', element: <OldRentalPath type="bike" /> },
  { path: 'cars', element: <OldRentalPath type="car" /> },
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
  { path: 'promotions', element: <PromotionsPage /> },
  { path: 'promotions/new', element: <CreatePromotionPage /> },
  { path: 'ads', element: <AdsPage /> },
  { path: 'ads/new', element: <NewAdPage /> },
  { path: 'events', element: <EventsPage /> },
  { path: 'events/new', element: <NewEventPage /> },
  { path: 'events/:id', element: <EventPage /> },
  { path: 'events/:id/edit', element: <EditEventPage /> },
  { path: 'offers', element: <OffersPage /> },
  { path: 'offers/new', element: <NewOfferPage /> },
  { path: 'offers/:id', element: <OfferPage /> },
  { path: 'offers/:id/edit', element: <EditOfferPage /> },
  // Where these pages were before the admin area.
  { path: 'rentals/manage', element: <Navigate to="/admin/rentals" replace /> },
  { path: 'review', element: <Navigate to="/admin/approvals" replace /> },
  { path: 'reports', element: <Navigate to="/admin/reports" replace /> },
  { path: 'notifications', element: <NotificationsPage /> },
  { path: 'explore', element: <ExplorePage /> },
  { path: 'search', element: <SearchPage />, handle: withSiteHeader },
  { path: 'submissions/:kind/:id', element: <SubmissionPage /> },
  { path: 'activity', element: <ActivityPage /> },
  { path: 'profile', element: <ProfilePage /> },
  { path: 'profile/edit', element: <EditProfilePage /> },
  { path: 'profile/security', element: <SecurityPage /> },
  { path: 'profile/permissions', element: <PermissionsPage /> },
  { path: 'help', element: <HelpPage /> },
  { path: 'about', element: <AboutPage /> },
  { path: 'photo-credits', element: <PhotoCreditsPage /> },
  { path: '*', element: <NotFoundPage /> },
];

export const routes = [
  { element: <AuthLayout />, errorElement: <CrashPage />, children: authPages },
  {
    element: <RequireAuth />,
    errorElement: <CrashPage />,
    children: [
      { path: 'admin/*', element: admin },
      { element: <Layout />, children: memberPages },
    ],
  },
];
