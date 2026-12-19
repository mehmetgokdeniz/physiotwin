import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { MachinesAdminPage } from './features/admin/MachinesAdminPage';
import { ThresholdsAdminPage } from './features/admin/ThresholdsAdminPage';
import { UsersAdminPage } from './features/admin/UsersAdminPage';
import { AlertsPage } from './features/alerts/AlertsPage';
import { LoginPage } from './features/auth/LoginPage';
import { ProtectedRoute } from './features/auth/ProtectedRoute';
import { FleetCommandPage } from './features/dashboard/FleetCommandPage';
import { KnowledgeLibraryPage } from './features/knowledge/KnowledgeLibraryPage';
import { DigitalTwinPage } from './features/machines/DigitalTwinPage';
import { MachineAnalyticsPage } from './features/machines/MachineAnalyticsPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TicketDetailPage } from './features/tickets/TicketDetailPage';
import { TicketsPage } from './features/tickets/TicketsPage';
import { VisualInspectionPage } from './features/visual/VisualInspectionPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10_000
    }
  }
});

export function App(): ReactElement {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/" element={<FleetCommandPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/tickets" element={<TicketsPage />} />
              <Route path="/tickets/:id" element={<TicketDetailPage />} />
              <Route path="/knowledge" element={<KnowledgeLibraryPage />} />
              <Route path="/machines/:id/twin" element={<DigitalTwinPage />} />
              <Route path="/machines/:id/analytics" element={<MachineAnalyticsPage />} />
              <Route path="/machines/:id/visual" element={<VisualInspectionPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route element={<ProtectedRoute allowedRoles={['SYSTEM_ADMIN']} />}>
                <Route path="/admin/machines" element={<MachinesAdminPage />} />
                <Route path="/admin/thresholds" element={<ThresholdsAdminPage />} />
                <Route path="/admin/users" element={<UsersAdminPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
