import React, { useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ScrollToTop } from './components/ScrollToTop';
import { ConnectionStatus } from './components/ConnectionStatus';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { FacilityDetailPage } from './pages/FacilityDetailPage';
import { BookingPage } from './pages/BookingPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { AdminPage } from './pages/AdminPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { FacilitiesPage } from './pages/FacilitiesPage';
import { ContactPage } from './pages/ContactPage';
import { ExecuteOnboarding } from './pages/ExecuteOnboarding';
import { TestLoginPage } from './pages/TestLoginPage';
import { SystemHealthCheck } from './pages/SystemHealthCheck';
import { LoginDiagnostics } from './pages/LoginDiagnostics';
import { QuickSetup } from './pages/QuickSetup';
import { FirebaseQuickSetup } from './pages/FirebaseQuickSetup';
import { AuthProvider, useAuth } from './contexts/AuthContext';

type Page = 'home' | 'login' | 'dashboard' | 'facility' | 'facilities' | 'booking' | 'bookings' | 'payments' | 'admin' | 'complaints' | 'contact' | 'execute-onboarding' | 'test-login' | 'system-health' | 'login-diagnostics' | 'quick-setup' | 'firebase-setup';

function AppContent() {
  const [currentPage, setCurrentPage] = useState<Page>('home');
  const [selectedFacility, setSelectedFacility] = useState<string>('badminton');
  
  const { user, member, loading, signOut, isAdmin } = useAuth();

  const handleNavigate = (page: string, data?: string) => {
    setCurrentPage(page as Page);
    if (page === 'facility' && data) {
      setSelectedFacility(data);
    }
    // Scroll to top on navigation
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOut();
    setCurrentPage('home');
  };

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-blue-950">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  const renderPage = () => {
    // Protected pages - require authentication
    const protectedPages = ['dashboard', 'booking', 'bookings', 'payments', 'complaints'];
    if (protectedPages.includes(currentPage) && !user) {
      return <LoginPage onNavigate={handleNavigate} />;
    }

    // Admin-only pages
    if (currentPage === 'admin' && !isAdmin) {
      return <HomePage onNavigate={handleNavigate} />;
    }

    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={handleNavigate} />;
      case 'login':
        return <LoginPage onNavigate={handleNavigate} />;
      case 'dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'facility':
        return <FacilityDetailPage facility={selectedFacility} onNavigate={handleNavigate} />;
      case 'facilities':
        return <FacilitiesPage onNavigate={handleNavigate} />;
      case 'booking':
        return <BookingPage onNavigate={handleNavigate} />;
      case 'bookings':
        return <MyBookingsPage onNavigate={handleNavigate} />;
      case 'payments':
        return <PaymentsPage onNavigate={handleNavigate} />;
      case 'admin':
        return <AdminPage onNavigate={handleNavigate} />;
      case 'complaints':
        return <ComplaintsPage onNavigate={handleNavigate} />;
      case 'contact':
        return <ContactPage onNavigate={handleNavigate} />;
      case 'execute-onboarding':
        return <ExecuteOnboarding />;
      case 'test-login':
        return <TestLoginPage onNavigate={handleNavigate} />;
      case 'system-health':
        return <SystemHealthCheck onNavigate={handleNavigate} />;
      case 'login-diagnostics':
        return <LoginDiagnostics onNavigate={handleNavigate} />;
      case 'quick-setup':
        return <QuickSetup onNavigate={handleNavigate} />;
      case 'firebase-setup':
        return <FirebaseQuickSetup onNavigate={handleNavigate} />;
      default:
        return <HomePage onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header 
        onNavigate={handleNavigate} 
        currentPage={currentPage}
        user={user}
        member={member}
        onLogout={handleLogout}
        isAdmin={isAdmin}
      />
      <main className="flex-1">
        {renderPage()}
      </main>
      {!['execute-onboarding', 'test-login'].includes(currentPage) && <Footer onNavigate={handleNavigate} />}
      <ScrollToTop />
      <ConnectionStatus />
    </div>
  );
}

// Main App component that wraps everything in AuthProvider
function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;