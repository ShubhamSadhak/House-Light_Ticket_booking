import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.tsx';
import { ToastContainer } from './components/ui/ToastContainer.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { ToastProvider } from './context/ToastContext.tsx';
import { AdminEventFormPage } from './pages/AdminEventFormPage.tsx';
import { AdminEventsPage } from './pages/AdminEventsPage.tsx';
import { EventDetailPage } from './pages/EventDetailPage.tsx';
import { EventsDashboardPage } from './pages/EventsDashboardPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { MyBookingsPage } from './pages/MyBookingsPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { AdminRoute, GuestRoute, ProtectedRoute } from './routes/Guards.tsx';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
      refetchOnWindowFocus: true,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <BrowserRouter>
            <AuthProvider>
              <Routes>
                <Route element={<AppShell />}>
                  <Route path="/" element={<LandingPage />} />

                  <Route element={<GuestRoute />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                  </Route>

                  <Route element={<ProtectedRoute />}>
                    <Route path="/events" element={<EventsDashboardPage />} />
                    <Route path="/events/:id" element={<EventDetailPage />} />
                    <Route path="/bookings" element={<MyBookingsPage />} />
                  </Route>

                  <Route element={<AdminRoute />}>
                    <Route path="/admin/events" element={<AdminEventsPage />} />
                    <Route path="/admin/events/new" element={<AdminEventFormPage />} />
                    <Route path="/admin/events/:id/edit" element={<AdminEventFormPage />} />
                  </Route>

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
              <ToastContainer />
            </AuthProvider>
          </BrowserRouter>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
