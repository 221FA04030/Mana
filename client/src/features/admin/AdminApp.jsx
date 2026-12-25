import { Navigate, useRoutes, useSearchParams } from 'react-router-dom';
import { NotFoundPage } from '../../app/ErrorPages.jsx';
import { AdminLayout } from './AdminLayout.jsx';
import { PROMOTIONS, RENTALS, SECTIONS } from './nav.js';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';
import { AnnouncementDetailPage, AnnouncementsPage } from './pages/AnnouncementsPage.jsx';
import { ApprovalsPage } from './pages/ApprovalsPage.jsx';
import { AuditPage } from './pages/AuditPage.jsx';
import { EditContentPage, NewContentPage } from './pages/ContentFormPage.jsx';
import { ContentItemPage } from './pages/ContentItemPage.jsx';
import { ContentPage } from './pages/ContentPage.jsx';
import { CreatePromotionPage, PromotionsPage } from './pages/PromotionsPage.jsx';
import { ModerationPage } from './pages/ModerationPage.jsx';
import { AdminNotificationsPage } from './pages/NotificationsPage.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { AdminProfilePage } from './pages/ProfilePage.jsx';
import { CasePage, ReportsPage } from './pages/ReportsPage.jsx';
import { RolePage, RolesPage } from './pages/RolesPage.jsx';
import { AdminSearchPage } from './pages/SearchPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { SightsPage } from './pages/SightsPage.jsx';
import { UserPage } from './pages/UserPage.jsx';
import { NewUserPage, UsersPage } from './pages/UsersPage.jsx';

/** Bikes and cars are one list: their own addresses open it with that category chosen, filters included. */
function ToRentals({ module }) {
  const [params] = useSearchParams();
  const query = new URLSearchParams({ ...Object.fromEntries(params), module });
  return <Navigate to={`/admin/rentals?${query}`} replace />;
}

/** Events and offers likewise, in the list they share with advertisements. */
function ToPromotions({ module }) {
  const [params] = useSearchParams();
  const query = new URLSearchParams(params);
  if (module === 'events') query.set('tab', 'events');
  return <Navigate to={`/admin/promotions?${query}`} replace />;
}

const pages = [
  { index: true, element: <OverviewPage /> },
  { path: 'analytics', element: <AnalyticsPage /> },
  { path: 'users', element: <UsersPage /> },
  { path: 'users/new', element: <NewUserPage /> },
  { path: 'users/:id', element: <UserPage /> },
  { path: 'roles', element: <RolesPage /> },
  { path: 'roles/new', element: <RolePage /> },
  { path: 'roles/:key', element: <RolePage /> },
  ...SECTIONS.flatMap(({ key }) => [
    {
      path: key,
      element: RENTALS.includes(key) ? (
        <ToRentals key={key} module={key} />
      ) : PROMOTIONS.includes(key) ? (
        <ToPromotions key={key} module={key} />
      ) : (
        <ContentPage key={key} module={key} />
      ),
    },
    { path: `${key}/new`, element: <NewContentPage key={key} module={key} /> },
    { path: `${key}/:id`, element: <ContentItemPage key={key} module={key} /> },
    { path: `${key}/:id/edit`, element: <EditContentPage key={key} module={key} /> },
  ]),
  { path: 'rentals', element: <ContentPage key="rentals" module="rentals" /> },
  { path: 'promotions', element: <PromotionsPage /> },
  { path: 'promotions/new', element: <CreatePromotionPage /> },
  { path: 'places', element: <SightsPage /> },
  { path: 'approvals', element: <ApprovalsPage /> },
  { path: 'reports', element: <ReportsPage /> },
  { path: 'reports/:kind/:id', element: <CasePage /> },
  { path: 'moderation', element: <ModerationPage /> },
  { path: 'notifications', element: <AdminNotificationsPage /> },
  { path: 'announcements', element: <AnnouncementsPage /> },
  { path: 'announcements/:id', element: <AnnouncementDetailPage /> },
  { path: 'audit', element: <AuditPage /> },
  { path: 'settings', element: <SettingsPage /> },
  { path: 'profile', element: <AdminProfilePage /> },
  { path: 'search', element: <AdminSearchPage /> },
  { path: 'dashboard', element: <Navigate to="/admin" replace /> },
  { path: '*', element: <NotFoundPage /> },
];

/** Everything under /admin. It loads as one piece, apart from the site, because only staff ever need it. */
export default function AdminApp() {
  return useRoutes([{ element: <AdminLayout />, children: pages }]);
}
