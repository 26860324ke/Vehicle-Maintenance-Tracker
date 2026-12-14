/**
 * DriveCare app shell: side menu on tablets and desktops, bottom tab bar on phones.
 */
import React from 'react';
import { Car, History, Home, Plus, Settings } from 'lucide-react';
import { ActiveTab, AppStateProvider, useAppState } from './context/AppContext';
import LoginScreen from './components/LoginScreen';
import DashboardScreen from './components/DashboardScreen';
import VehiclesScreen from './components/VehiclesScreen';
import VehicleDetailScreen from './components/VehicleDetailScreen';
import HistoryScreen from './components/HistoryScreen';
import SettingsScreen from './components/SettingsScreen';
import { LogServiceDialog } from './components/dialogs';
import { Logo } from './components/ui';

type NavKey = 'dashboard' | 'vehicles' | 'history' | 'settings';

function AppLayout() {
  const { user, isAuthenticated, isSessionLoading, activeTab, selectedVehicleId, navigateTo, logServiceVehicleId, openLogService, closeLogService, tx } = useAppState();

  if (isSessionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-brand-soft border-t-brand animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) return <LoginScreen />;

  const nav: Array<{ key: NavKey; label: string; icon: typeof Home }> = [
    { key: 'dashboard', label: tx('Home', '首頁'), icon: Home },
    { key: 'vehicles', label: tx('Garage', '車庫'), icon: Car },
    { key: 'history', label: tx('History', '紀錄'), icon: History },
    { key: 'settings', label: tx('Settings', '設定'), icon: Settings },
  ];
  const isActive = (key: NavKey) => activeTab === key || (key === 'vehicles' && activeTab === 'vehicle-detail');

  const screens: Partial<Record<ActiveTab, React.ReactNode>> = {
    dashboard: <DashboardScreen />,
    vehicles: <VehiclesScreen />,
    'vehicle-detail': <VehicleDetailScreen />,
    history: <HistoryScreen />,
    settings: <SettingsScreen />,
  };

  return (
    <div className="min-h-screen md:flex">
      {/* Side menu: tablets and desktops */}
      <aside className="hidden md:flex md:sticky md:top-0 md:h-screen w-60 lg:w-64 shrink-0 flex-col gap-6 bg-white border-r border-gray-200 px-4 py-7">
        <button onClick={() => navigateTo('dashboard')} className="flex items-center gap-2.5 px-2 cursor-pointer">
          <Logo size={34} />
          <span className="font-display text-xl font-extrabold">DriveCare</span>
        </button>
        <nav aria-label={tx('Main', '主選單')} className="flex flex-col gap-1">
          {nav.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => navigateTo(key)}
              aria-current={isActive(key) ? 'page' : undefined}
              className={`h-11 px-3 rounded-xl flex items-center gap-2.5 text-sm cursor-pointer transition ${
                isActive(key) ? 'bg-brand-soft text-brand font-bold' : 'text-gray-700 font-semibold hover:bg-gray-100'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
        <button onClick={() => openLogService()} className="h-12 rounded-xl bg-gray-900 text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-gray-800 cursor-pointer">
          <Plus className="h-[18px] w-[18px]" strokeWidth={2.6} aria-hidden="true" />
          {tx('Log a service', '登錄保養')}
        </button>
        {user && (
          <button onClick={() => navigateTo('settings')} className="mt-auto flex items-center gap-2.5 rounded-xl p-2 text-left hover:bg-gray-100 cursor-pointer">
            <span aria-hidden="true" className="h-9 w-9 shrink-0 rounded-full bg-brand-soft text-brand font-bold inline-flex items-center justify-center">
              {(user.name || user.email || '?').trim().charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold truncate">{user.name}</span>
              <span className="block text-xs text-gray-600 truncate">{user.email}</span>
            </span>
          </button>
        )}
      </aside>

      <main className="flex-1 min-w-0 px-5 sm:px-8 lg:px-12 pt-[max(2.5rem,env(safe-area-inset-top))] md:pt-9 pb-32 md:pb-12">
        <div className="max-w-[1040px] mx-auto">{screens[activeTab] ?? <DashboardScreen />}</div>
      </main>

      {/* Bottom tab bar: phones */}
      <nav
        aria-label={tx('Main', '主選單')}
        className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t border-gray-200 grid grid-cols-5 items-start px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        {[nav[0], nav[1], null, nav[2], nav[3]].map((item, idx) =>
          item ? (
            <button
              key={item.key}
              onClick={() => navigateTo(item.key)}
              aria-current={isActive(item.key) ? 'page' : undefined}
              className={`h-12 flex flex-col items-center justify-center gap-0.5 text-[11px] cursor-pointer ${isActive(item.key) ? 'text-brand font-bold' : 'text-gray-600 font-semibold'}`}
            >
              <item.icon className="h-6 w-6" aria-hidden="true" />
              {item.label}
            </button>
          ) : (
            <button
              key={`add-${idx}`}
              onClick={() => openLogService(activeTab === 'vehicle-detail' && selectedVehicleId ? selectedVehicleId : undefined)}
              aria-label={tx('Log a service', '登錄保養')}
              className="justify-self-center -mt-7 h-14 w-14 rounded-full border-4 border-white bg-gray-900 text-white inline-flex items-center justify-center shadow-md cursor-pointer"
            >
              <Plus className="h-6 w-6" strokeWidth={2.6} aria-hidden="true" />
            </button>
          ),
        )}
      </nav>

      {logServiceVehicleId !== null && <LogServiceDialog vehicleId={logServiceVehicleId} onClose={closeLogService} />}
    </div>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <AppLayout />
    </AppStateProvider>
  );
}
