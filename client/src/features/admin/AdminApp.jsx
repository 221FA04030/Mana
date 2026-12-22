import { Navigate, useRoutes } from 'react-router-dom';
import { NotFoundPage } from '../../app/ErrorPages.jsx';
import { AdminLayout } from './AdminLayout.jsx';
import { SECTIONS } from './nav.js';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';
import { AnnouncementsPage } from './pages/AnnouncementsPage.jsx';
import { ApprovalsPage } from './pages/ApprovalsPage.jsx';
import { AuditPage } from './pages/AuditPage.jsx';
import { EditContentPage, NewContentPage } from './pages/ContentFormPage.jsx';
import { ContentItemPage } from './pages/ContentItemPage.jsx';
import { ContentPage } from './pages/ContentPage.jsx';
import { ModerationPage } from './pages/ModerationPage.jsx';
import { AdminNotificationsPage } from './pages/NotificationsPage.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { AdminProfilePage } from './pages/ProfilePage.jsx';
import { CasePage, ReportsPage } from './pages/ReportsPage.jsx';
import { RolePage, RolesPage } from './pages/RolesPage.jsx';
import { AdminSearchPage } from './pages/SearchPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { UserPage } from './pages/UserPage.jsx';
import { NewUserPage, UsersPage } from './pages/UsersPage.jsx';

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
    { path: key, element: <ContentPage key={key} module={key} /> },
    { path: `${key}/new`, element: <NewContentPage key={key} module={key} /> },
    { path: `${key}/:id`, element: <ContentItemPage key={key} module={key} /> },
    { path: `${key}/:id/edit`, element: <EditContentPage key={key} module={key} /> },
  ]),
  { path: 'approvals', element: <ApprovalsPage /> },
  { path: 'reports', element: <ReportsPage /> },
  { path: 'reports/:kind/:id', element: <CasePage /> },
  { path: 'moderation', element: <ModerationPage /> },
  { path: 'notifications', element: <AdminNotificationsPage /> },
  { path: 'announcements', element: <AnnouncementsPage /> },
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
