import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnalyticsPageSkeleton } from '@/pages/formAnalytics/AnalyticsSkeleton';
import { BookingsPageSkeleton } from '@/pages/bookings/BookingsPageSkeleton';
import { PageFallback } from '@/app/PageFallback';
import { SmallScreenGate } from '@/components/builder/SmallScreenGate';
import { DEFAULT_WORKSPACE } from '@/lib/api';
import { isDemoWorkspace } from '@/lib/demoWorkspace';
import { useWorkspaceId } from '@/hooks/useWorkspaceId';
import { useDismissOnHostFocus } from '@/hooks/useDismissOnHostFocus';

const FormListPage = lazy(() => import('@/pages/FormListPage').then((m) => ({ default: m.FormListPage })));
const FormBuilderPage = lazy(() => import('@/pages/FormBuilderPage').then((m) => ({ default: m.FormBuilderPage })));
const CreateFormPage = lazy(() => import('@/pages/CreateFormPage').then((m) => ({ default: m.CreateFormPage })));
const EntriesPage = lazy(() => import('@/pages/EntriesPage').then((m) => ({ default: m.EntriesPage })));
const PublicFormPage = lazy(() => import('@/pages/PublicFormPage').then((m) => ({ default: m.PublicFormPage })));
const FormAnalyticsPage = lazy(() => import('@/pages/formAnalytics/FormAnalyticsPage'));
const LeadSourcesPage = lazy(() => import('@/pages/leadSources/LeadSourcesPage'));
const BookingsPage = lazy(() => import('@/pages/bookings/BookingsPage'));

function NewFormRoute() {
  const workspaceId = useWorkspaceId();
  if (isDemoWorkspace(workspaceId)) return <Navigate to={`/${workspaceId}/forms`} replace />;
  return <FormBuilderPage />;
}

function CreateFormRoute() {
  const workspaceId = useWorkspaceId();
  if (isDemoWorkspace(workspaceId)) return <Navigate to={`/${workspaceId}/forms`} replace />;
  return (
    <SmallScreenGate>
      <CreateFormPage />
    </SmallScreenGate>
  );
}

function EntriesRoute() {
  const workspaceId = useWorkspaceId();
  if (isDemoWorkspace(workspaceId)) return <Navigate to={`/${workspaceId}/forms`} replace />;
  return <EntriesPage />;
}

export function App() {
  useDismissOnHostFocus();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to={`/${DEFAULT_WORKSPACE}/forms`} replace />} />

        <Route path="/:workspaceId/forms" element={<PageFallback><FormListPage /></PageFallback>} />
        <Route path="/:workspaceId/forms/new" element={<PageFallback><NewFormRoute /></PageFallback>} />
        <Route path="/:workspaceId/forms/create" element={<PageFallback><CreateFormRoute /></PageFallback>} />
        <Route
          path="/:workspaceId/forms/analytics"
          element={
            <Suspense
              fallback={
                <AnalyticsPageSkeleton title="Lead insights" description="How every form in this workspace is performing." />
              }
            >
              <FormAnalyticsPage />
            </Suspense>
          }
        />
        <Route
          path="/:workspaceId/forms/sources"
          element={
            <Suspense
              fallback={
                <AnalyticsPageSkeleton
                  title="Lead sources"
                  description="Which marketing brings leads, and which of them you win, across every form."
                />
              }
            >
              <LeadSourcesPage />
            </Suspense>
          }
        />
        <Route
          path="/:workspaceId/forms/bookings"
          element={
            <Suspense fallback={<BookingsPageSkeleton />}>
              <BookingsPage />
            </Suspense>
          }
        />
        <Route path="/:workspaceId/forms/:id/edit" element={<PageFallback><FormBuilderPage /></PageFallback>} />
        <Route path="/:workspaceId/forms/:id/entries" element={<PageFallback><EntriesRoute /></PageFallback>} />
        <Route path="/form/:id/view" element={<PageFallback quiet><PublicFormPage /></PageFallback>} />
        <Route path="/from/:id/view" element={<PageFallback quiet><PublicFormPage /></PageFallback>} />
      </Routes>
    </BrowserRouter>
  );
}
