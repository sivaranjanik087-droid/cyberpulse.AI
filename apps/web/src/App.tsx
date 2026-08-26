import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/store/authStore';
import Layout from '@/components/layout/Layout';
import LoginPage from '@/pages/LoginPage';
import OverviewPage from '@/pages/OverviewPage';
import LiveMonitorPage from '@/pages/LiveMonitorPage';
import IncidentsPage from '@/pages/IncidentsPage';
import IncidentDetailPage from '@/pages/IncidentDetailPage';
import EventsPage from '@/pages/EventsPage';
import UsersPage from '@/pages/UsersPage';
import DevicesPage from '@/pages/DevicesPage';
import BehaviorPage from '@/pages/BehaviorPage';
import ThreatIntelPage from '@/pages/ThreatIntelPage';
import DetectionRulesPage from '@/pages/DetectionRulesPage';
import ResponseCenterPage from '@/pages/ResponseCenterPage';
import SimulationPage from '@/pages/SimulationPage';
import AnalyticsPage from '@/pages/AnalyticsPage';
import AuditPage from '@/pages/AuditPage';
import CopilotPage from '@/pages/CopilotPage';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/" /> : <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
            <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/live" element={<LiveMonitorPage />} />
              <Route path="/incidents" element={<IncidentsPage />} />
              <Route path="/incidents/:id" element={<IncidentDetailPage />} />
              <Route path="/events" element={<EventsPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/devices" element={<DevicesPage />} />
              <Route path="/behavior" element={<BehaviorPage />} />
              <Route path="/threat-intel" element={<ThreatIntelPage />} />
              <Route path="/detection-rules" element={<DetectionRulesPage />} />
              <Route path="/response" element={<ResponseCenterPage />} />
              <Route path="/simulation" element={<SimulationPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/audit" element={<AuditPage />} />
              <Route path="/copilot" element={<CopilotPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
