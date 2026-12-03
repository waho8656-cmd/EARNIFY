import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EarnifyProvider, useEarnify } from './context/EarnifyContext';
import { AppLayout } from './components/AppLayout';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { MonetizationPage } from './pages/MonetizationPage';
import { ExplorePage } from './pages/ExplorePage';
import { SocialFeedPage } from './pages/SocialFeedPage';
import { PackagesPage } from './pages/PackagesPage';
import { TasksPage } from './pages/TasksPage';
import { TaskDetailsPage } from './pages/TaskDetailsPage';
import { CreatorStudioPage } from './pages/CreatorStudioPage';
import { CommunitiesPage } from './pages/CommunitiesPage';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { BusinessHubPage } from './pages/BusinessHubPage';
import { WalletPage } from './pages/WalletPage';
import { ReferralsPage } from './pages/ReferralsPage';
import { ProfilePage } from './pages/ProfilePage';
import { StorePage } from './pages/StorePage';
import { SettingsPage } from './pages/SettingsPage';
import { SupportPage } from './pages/SupportPage';
import { AdminPage } from './pages/AdminPage';

const ActiveView: React.FC = () => {
  const { user, activeRoute, authReady } = useEarnify();

  if (!authReady) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
        <div className="h-64 rounded-2xl bg-white dark:bg-slate-900 animate-pulse" />
      </div>
    );
  }

  if (!user && activeRoute !== 'admin') {
    return <HomePage />;
  }

  switch (activeRoute) {
    case 'home':
      return <HomePage />;
    case 'monetization':
      return <MonetizationPage />;
    case 'explore':
      return <ExplorePage />;
    case 'feed':
      return <SocialFeedPage />;
    case 'packages':
      return <PackagesPage />;
    case 'tasks':
      return <TasksPage />;
    case 'task-details':
      return <TaskDetailsPage />;
    case 'creator':
      return <CreatorStudioPage />;
    case 'communities':
      return <CommunitiesPage />;
    case 'messages':
      return <MessagesPage />;
    case 'notifications':
      return <NotificationsPage />;
    case 'business':
      return <BusinessHubPage />;
    case 'wallet':
      return <WalletPage />;
    case 'referrals':
      return <ReferralsPage />;
    case 'profile':
      return <ProfilePage />;
    case 'store':
      return <StorePage />;
    case 'settings':
      return <SettingsPage />;
    case 'support':
      return <SupportPage />;
    case 'admin':
      return <AdminPage />;
    default:
      return <HomePage />;
  }
};

export default function App() {
  return (
    <ErrorBoundary>
      <EarnifyProvider>
        <AppLayout>
          <ActiveView />
        </AppLayout>
        <AuthModal />
      </EarnifyProvider>
    </ErrorBoundary>
  );
}
