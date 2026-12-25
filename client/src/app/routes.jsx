import { Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import { Skeleton } from '../components/Skeleton.jsx';
import { LISTING_TYPES } from '../config/listingTypes.js';
import { isRental } from '../config/rentals.js';
import { PLACE_TYPES } from '../config/placeTypes.js';
import { AuthLayout } from '../features/auth/AuthLayout.jsx';
import { RequireAuth } from '../features/auth/RequireAuth.jsx';
import { CrashPage, NotFoundPage } from './ErrorPages.jsx';
import { PublicLayout } from './PublicLayout.jsx';
import { Layout } from './Layout.jsx';
import { lazyPage } from './lazyPage.js';

/** Each page is a file of its own, loaded when it is first opened (or a little before: see preload.js). */
const AboutPage = lazyPage(() => import('../features/about/AboutPage.jsx'), 'AboutPage');
const HelpPage = lazyPage(() => import('../features/about/HelpPage.jsx'), 'HelpPage');
const CommunityPage = lazyPage(() => import('../features/community/CommunityPage.jsx'), 'CommunityPage');
const ActivityPage = lazyPage(() => import('../features/account/ActivityPage.jsx'), 'ActivityPage');
const EditProfilePage = lazyPage(() => import('../features/account/EditProfilePage.jsx'), 'EditProfilePage');
const PermissionsPage = lazyPage(() => import('../features/account/PermissionsPage.jsx'), 'PermissionsPage');
const ProfilePage = lazyPage(() => import('../features/account/ProfilePage.jsx'), 'ProfilePage');
const SecurityPage = lazyPage(() => import('../features/account/SecurityPage.jsx'), 'SecurityPage');
const ForgotPasswordPage = lazyPage(
  () => import('../features/auth/ForgotPasswordPage.jsx'),
  'ForgotPasswordPage',
);
const ResetPasswordPage = lazyPage(
  () => import('../features/auth/ResetPasswordPage.jsx'),
  'ResetPasswordPage',
);
const LoginPage = lazyPage(() => import('../features/auth/LoginPage.jsx'), 'LoginPage');
const RegisterPage = lazyPage(() => import('../features/auth/RegisterPage.jsx'), 'RegisterPage');
const NewPostPage = lazyPage(() => import('../features/community/NewPostPage.jsx'), 'NewPostPage');
const EditPostPage = lazyPage(() => import('../features/community/EditPostPage.jsx'), 'EditPostPage');
const PostPage = lazyPage(() => import('../features/community/PostPage.jsx'), 'PostPage');
const PhotoCreditsPage = lazyPage(
  () => import('../features/credits/PhotoCreditsPage.jsx'),
  'PhotoCreditsPage',
);
const EditEventPage = lazyPage(() => import('../features/events/EventFormPage.jsx'), 'EditEventPage');
const NewEventPage = lazyPage(() => import('../features/events/EventFormPage.jsx'), 'NewEventPage');
const EventPage = lazyPage(() => import('../features/events/EventPage.jsx'), 'EventPage');
const EventsPage = lazyPage(() => import('../features/events/EventsPage.jsx'), 'EventsPage');
const ExplorePage = lazyPage(() => import('../features/explore/ExplorePage.jsx'), 'ExplorePage');
const HomePage = lazyPage(() => import('../features/home/HomePage.jsx'), 'HomePage');
const HousesPage = lazyPage(() => import('../features/listings/HousesPage.jsx'), 'HousesPage');
const EditListingPage = lazyPage(() => import('../features/listings/ListingFormPage.jsx'), 'EditListingPage');
const NewListingPage = lazyPage(() => import('../features/listings/ListingFormPage.jsx'), 'NewListingPage');
const ListingPage = lazyPage(() => import('../features/listings/ListingPage.jsx'), 'ListingPage');
const MarketPage = lazyPage(() => import('../features/listings/MarketPage.jsx'), 'MarketPage');
const NewRentalPage = lazyPage(() => import('../features/listings/RentalsPage.jsx'), 'NewRentalPage');
const OldRentalPath = lazyPage(() => import('../features/listings/RentalsPage.jsx'), 'OldRentalPath');
const RentalsPage = lazyPage(() => import('../features/listings/RentalsPage.jsx'), 'RentalsPage');
const ApplicationsPage = lazyPage(() => import('../features/jobs/ApplicationsPage.jsx'), 'ApplicationsPage');
const EditJobPage = lazyPage(() => import('../features/jobs/JobFormPage.jsx'), 'EditJobPage');
const NewJobPage = lazyPage(() => import('../features/jobs/JobFormPage.jsx'), 'NewJobPage');
const JobPage = lazyPage(() => import('../features/jobs/JobPage.jsx'), 'JobPage');
const JobsPage = lazyPage(() => import('../features/jobs/JobsPage.jsx'), 'JobsPage');
const EditStallPage = lazyPage(() => import('../features/streetfood/StallFormPage.jsx'), 'EditStallPage');
const NewStallPage = lazyPage(() => import('../features/streetfood/StallFormPage.jsx'), 'NewStallPage');
const StallPage = lazyPage(() => import('../features/streetfood/StallPage.jsx'), 'StallPage');
const StreetFoodPage = lazyPage(() => import('../features/streetfood/StreetFoodPage.jsx'), 'StreetFoodPage');
const NotificationsPage = lazyPage(
  () => import('../features/notifications/NotificationsPage.jsx'),
  'NotificationsPage',
);
const AnnouncementPage = lazyPage(
  () => import('../features/notifications/AnnouncementPage.jsx'),
  'AnnouncementPage',
);
const EditOfferPage = lazyPage(() => import('../features/offers/OfferFormPage.jsx'), 'EditOfferPage');
const NewAdPage = lazyPage(() => import('../features/offers/OfferFormPage.jsx'), 'NewAdPage');
const NewOfferPage = lazyPage(() => import('../features/offers/OfferFormPage.jsx'), 'NewOfferPage');
const OfferPage = lazyPage(() => import('../features/offers/OfferPage.jsx'), 'OfferPage');
const AdsPage = lazyPage(() => import('../features/offers/OffersPage.jsx'), 'AdsPage');
const OffersPage = lazyPage(() => import('../features/offers/OffersPage.jsx'), 'OffersPage');
const PersonPage = lazyPage(() => import('../features/people/PersonPage.jsx'), 'PersonPage');
const EditPlacePage = lazyPage(() => import('../features/places/PlaceFormPage.jsx'), 'EditPlacePage');
const NewPlacePage = lazyPage(() => import('../features/places/PlaceFormPage.jsx'), 'NewPlacePage');
const PlacePage = lazyPage(() => import('../features/places/PlacePage.jsx'), 'PlacePage');
const PlacesPage = lazyPage(() => import('../features/places/PlacesPage.jsx'), 'PlacesPage');
const CreatePromotionPage = lazyPage(
  () => import('../features/promotions/CreatePromotionPage.jsx'),
  'CreatePromotionPage',
);
const PromotionsPage = lazyPage(() => import('../features/promotions/PromotionsPage.jsx'), 'PromotionsPage');
const SearchPage = lazyPage(() => import('../features/search/SearchPage.jsx'), 'SearchPage');
const SubmissionPage = lazyPage(() => import('../features/submissions/SubmissionPage.jsx'), 'SubmissionPage');
const AdminApp = lazyPage(() => import('../features/admin/AdminApp.jsx'), 'default');
const admin = (
  <Suspense fallback={<Skeleton className="h-dvh" />}>
    <AdminApp />
  </Suspense>
);

const PrivacyPage = lazyPage(() => import('../features/about/LegalPages.jsx'), 'PrivacyPage');
const TermsPage = lazyPage(() => import('../features/about/LegalPages.jsx'), 'TermsPage');
const DeleteAccountPage = lazyPage(() => import('../features/about/LegalPages.jsx'), 'DeleteAccountPage');

/** For everyone, signed in or not: the app stores and visitors must be able to read them. */
const publicPages = [
  { path: 'privacy', element: <PrivacyPage /> },
  { path: 'terms', element: <TermsPage /> },
  { path: 'delete-account', element: <DeleteAccountPage /> },
];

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
  { path: 'posts/:id/edit', element: <EditPostPage /> },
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
  { path: 'street-food', element: <StreetFoodPage /> },
  { path: 'street-food/new', element: <NewStallPage /> },
  { path: 'street-food/:id', element: <StallPage /> },
  { path: 'street-food/:id/edit', element: <EditStallPage /> },
  { path: 'jobs', element: <JobsPage /> },
  { path: 'jobs/new', element: <NewJobPage /> },
  { path: 'jobs/:id', element: <JobPage /> },
  { path: 'jobs/:id/edit', element: <EditJobPage /> },
  { path: 'jobs/:id/applications', element: <ApplicationsPage /> },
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
  { path: 'announcements/:id', element: <AnnouncementPage /> },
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
  { element: <PublicLayout />, errorElement: <CrashPage />, children: publicPages },
  {
    element: <RequireAuth />,
    errorElement: <CrashPage />,
    children: [
      { path: 'admin/*', element: admin },
      { element: <Layout />, children: memberPages },
    ],
  },
];
