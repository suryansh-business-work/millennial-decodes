import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import { Navigate, RouterProvider, createBrowserRouter, useLocation, useRouteError, type RouteObject } from 'react-router';
import { boot } from './boot';
import { PickProvider } from './media';
import { PanelProvider } from './panel';
import { Consent, Login } from './pages/gate';
import { Shell } from './shell';
import { theme } from './theme';
import { A, FeedbackProvider, Page } from './ui';

const page = (path: string, load: () => Promise<{ default: ComponentType }>): RouteObject => ({ path, lazy: async () => ({ Component: (await load()).default }), HydrateFallback: () => null });
/** Addresses from before, also in old Slack messages. */
function Moved({ to }: { to: string }) { const l = useLocation(); return <Navigate replace to={`${to}${l.search}${l.hash}`} />; }
function OldSettings() { const h = useLocation().hash.slice(1); return <Navigate replace to={`/settings/${['comments', 'profiles', 'search', 'redirects'].includes(h) ? h : 'site'}`} />; }
const Missing = () => <Page title="This page does not exist"><p>Pick something from the menu, or <A to="/">go to the dashboard</A>.</p></Page>;
/** After a new version went live, an open tab asks for files that are gone. Loading the page again fixes it. */
function Broken() {
  const e = useRouteError() as Error, stale = /dynamically imported|module script|Failed to fetch/i.test(e?.message ?? ''), key = 'md-reloaded';
  if (stale && Date.now() - Number(sessionStorage.getItem(key) ?? 0) > 20_000) { sessionStorage.setItem(key, String(Date.now())); location.reload(); return null; }
  return <Page title="Something went wrong"><p>{e?.message}</p><p><a href="">Load the page again</a></p></Page>;
}

const router = boot.view === 'panel' ? createBrowserRouter([{
  element: <PanelProvider><PickProvider><Shell /></PickProvider></PanelProvider>, HydrateFallback: () => null,
  children: [{ errorElement: <Broken />, children: [
    page('/', () => import('./pages/dashboard')), page('/posts', () => import('./pages/posts')), page('/posts/:id', () => import('./pages/post')), page('/categories', () => import('./pages/categories')), page('/tags', () => import('./pages/tags')), page('/authors', () => import('./pages/authors')),
    page('/comments', () => import('./pages/comments')), page('/newsletter', () => import('./pages/newsletter')), page('/videos', () => import('./pages/videos')), page('/videos/:id', () => import('./pages/video')), page('/files', () => import('./pages/files')), page('/reports', () => import('./pages/reports')), page('/links', () => import('./pages/links')), page('/links/:id', () => import('./pages/link')),
    page('/integrations', () => import('./pages/integrations')), page('/slack', () => import('./pages/slack')), page('/mcp-connection', () => import('./pages/mcp')), page('/settings/emails', () => import('./pages/emails')), page('/settings/redirects', () => import('./pages/redirects')), page('/settings/:part', () => import('./pages/settings')),
    page('/activity', () => import('./pages/activity')), page('/profile', () => import('./pages/profile')),
    { path: '/settings', Component: OldSettings }, { path: '/uploads', element: <Moved to="/files" /> }, { path: '/topics', element: <Moved to="/categories" /> }, { path: '*', Component: Missing },
  ] }],
}], { basename: boot.base || '/' }) : createBrowserRouter([{ path: '*', Component: boot.view === 'login' ? Login : Consent }]);

createRoot(document.getElementById('root')!).render(
  <StrictMode><ThemeProvider theme={theme}><CssBaseline /><LocalizationProvider dateAdapter={AdapterDayjs}><FeedbackProvider><RouterProvider router={router} /></FeedbackProvider></LocalizationProvider></ThemeProvider></StrictMode>,
);
