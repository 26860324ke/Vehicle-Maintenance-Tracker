import { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { api, setToken, getToken } from '../lib/api';
import { User, Vehicle, VehicleWithDetails, Reminder, MaintenanceLog } from '../types';
import { ThemeId, DEFAULT_THEME, THEME_STORAGE_KEY, THEMES, applyTheme } from '../lib/theme';
import { LanguageType, CurrencyType, getTranslation } from '../lib/i18n';

interface AlertStatusData {
  overdue: Array<Reminder & { vehicleName: string; statusReason: string }>;
  due: Array<Reminder & { vehicleName: string; statusReason: string }>;
  upcoming: Array<Reminder & { vehicleName: string; statusReason: string }>;
}

export type ActiveTab = 'dashboard' | 'vehicles' | 'vehicle-detail' | 'history' | 'settings' | 'login' | 'register';

interface AppContextType {
  // Authentication states
  user: Omit<User, 'passwordHash'> | null;
  token: string | null;
  isAuthenticated: boolean;
  isSessionLoading: boolean;
  authError: string | null;

  // Global UI States
  activeTab: ActiveTab;
  selectedVehicleId: string | null;
  globalAlerts: AlertStatusData | null;
  vehicles: Array<Vehicle & { logsCount: number; remindersCount: number; lastServiceDate: string }>;
  activeVehicleDetails: VehicleWithDetails | null;
  vehicleDetailError: string | null;
  unitPreference: 'imperial' | 'metric';
  setUnitPreference: (unit: 'imperial' | 'metric') => void;

  // i18n & Financial selection attributes
  languagePreference: LanguageType;
  setLanguagePreference: (lang: LanguageType) => void;
  currencyPreference: CurrencyType;
  setCurrencyPreference: (curr: CurrencyType) => void;
  t: (key: string) => string;
  /** Inline bilingual text: returns zh when the language is Traditional Chinese. */
  tx: (en: string, zh: string) => string;

  // Theme colour
  themePreference: ThemeId;
  setThemePreference: (theme: ThemeId) => void;

  // Every record on the device (for the dashboard and history)
  allLogs: MaintenanceLog[];
  allReminders: Reminder[];

  // Global "log a service" dialog (null = closed, '' = pick a vehicle)
  logServiceVehicleId: string | null;
  openLogService: (vehicleId?: string) => void;
  closeLogService: () => void;

  // API Refreshers
  refreshAllData: () => Promise<void>;
  navigateTo: (tab: ActiveTab, vehicleId?: string | null) => void;

  // Auth Operations
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Safe standard Storage wrapper for private/highly-sandboxed environments (e.g. Safari / custom iframe)
const safeLocalStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  },
  setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch (_) {}
  }
};

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Omit<User, 'passwordHash'> | null>(null);
  const [token, setTokenState] = useState<string | null>(getToken());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isSessionLoading, setIsSessionLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('login');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [globalAlerts, setGlobalAlerts] = useState<AlertStatusData | null>(null);
  const [vehicles, setVehicles] = useState<Array<Vehicle & { logsCount: number; remindersCount: number; lastServiceDate: string }>>([]);
  const [activeVehicleDetails, setActiveVehicleDetails] = useState<VehicleWithDetails | null>(null);
  const [vehicleDetailError, setVehicleDetailError] = useState<string | null>(null);
  const [allLogs, setAllLogs] = useState<MaintenanceLog[]>([]);
  const [allReminders, setAllReminders] = useState<Reminder[]>([]);
  const [logServiceVehicleId, setLogServiceVehicleId] = useState<string | null>(null);

  const [themePreference, setThemePreferenceState] = useState<ThemeId>(() => {
    const saved = safeLocalStorage.getItem(THEME_STORAGE_KEY);
    return THEMES.some((th) => th.id === saved) ? (saved as ThemeId) : DEFAULT_THEME;
  });

  const setThemePreference = (theme: ThemeId) => {
    setThemePreferenceState(theme);
    safeLocalStorage.setItem(THEME_STORAGE_KEY, theme);
  };

  useEffect(() => {
    applyTheme(themePreference);
  }, [themePreference]);

  useEffect(() => {
    document.documentElement.lang = languagePreference === 'zh-TW' ? 'zh-Hant' : 'en';
  });

  const openLogService = (vehicleId?: string) => setLogServiceVehicleId(vehicleId ?? '');
  const closeLogService = () => setLogServiceVehicleId(null);

  const [unitPreference, setUnitPreferenceState] = useState<'imperial' | 'metric'>('metric');

  const setUnitPreference = (unit: 'imperial' | 'metric') => {
    // Force metric-only as requested
    setUnitPreferenceState('metric');
  };

  const [languagePreference, setLanguagePreferenceState] = useState<LanguageType>(() => {
    const saved = safeLocalStorage.getItem('drivecare_language_preference');
    return (saved === 'en' || saved === 'zh-TW') ? saved : 'en';
  });

  const [currencyPreference, setCurrencyPreferenceState] = useState<CurrencyType>(() => {
    const saved = safeLocalStorage.getItem('drivecare_currency_preference');
    return (saved === 'CAD' || saved === 'TWD') ? saved : 'CAD';
  });

  const setLanguagePreference = (lang: LanguageType) => {
    setLanguagePreferenceState(lang);
    safeLocalStorage.setItem('drivecare_language_preference', lang);
  };

  const setCurrencyPreference = (curr: CurrencyType) => {
    setCurrencyPreferenceState(curr);
    safeLocalStorage.setItem('drivecare_currency_preference', curr);
  };

  const t = (key: string) => {
    return getTranslation(key, languagePreference);
  };

  const tx = (en: string, zh: string) => (languagePreference === 'zh-TW' ? zh : en);

  // Restore a signed-in session on load
  useEffect(() => {
    const initializeSession = async () => {
      const savedToken = getToken();
      if (!savedToken) {
        setIsSessionLoading(false);
        setIsAuthenticated(false);
        setActiveTab('login');
        return;
      }

      try {
        const response = await api.auth.me();
        setUser(response.user);
        setIsAuthenticated(true);
        setTokenState(savedToken);
        setActiveTab('dashboard');
      } catch (err: any) {
        if (err?.message !== 'No active sessions found.') {
          console.warn('Session restoration skipped:', err?.message || err);
        }
        setToken(null);
        setTokenState(null);
        setIsAuthenticated(false);
        setActiveTab('login');
      } finally {
        setIsSessionLoading(false);
      }
    };

    initializeSession();
  }, []);

  // Sync data whenever logged in state or tab changes
  useEffect(() => {
    if (isAuthenticated) {
      refreshAllData().catch(console.error);
    }
  }, [isAuthenticated, activeTab, selectedVehicleId]);

  // Increments on every refresh so a slower, older refresh can't overwrite newer data.
  const refreshCounter = useRef(0);

  const refreshAllData = async () => {
    if (!isAuthenticated) return;
    const refreshId = ++refreshCounter.current;
    const isStale = () => refreshId !== refreshCounter.current;

    // 1. Load the selected vehicle first, independent of the other steps,
    //    so a failure elsewhere can never leave the detail screen empty.
    if (selectedVehicleId) {
      try {
        const detail = await api.vehicles.get(selectedVehicleId);
        if (!isStale()) {
          setActiveVehicleDetails(detail);
          setVehicleDetailError(null);
        }
      } catch (err: any) {
        console.error('Failed to load vehicle details:', err);
        if (!isStale()) setVehicleDetailError(err?.message || 'Failed to load vehicle');
      }
    } else if (!isStale()) {
      setActiveVehicleDetails(null);
      setVehicleDetailError(null);
    }

    // 2. Every car, service and reminder the user owns, in one parallel read.
    try {
      const all = await api.loadAll();
      if (!isStale()) {
        setVehicles(all.vehicles);
        setAllLogs(all.logs);
        setAllReminders(all.reminders);
      }
    } catch (err) {
      console.error('Failed to load your garage:', err);
    }
  };

  const navigateTo = async (tab: ActiveTab, vehicleId: string | null = null) => {
    // Load the vehicle's details before switching screens, so the detail
    // screen never renders empty for a frame.
    if (vehicleId) {
      try {
        const detail = await api.vehicles.get(vehicleId);
        setActiveVehicleDetails(detail);
        setVehicleDetailError(null);
      } catch (err: any) {
        setActiveVehicleDetails(null);
        setVehicleDetailError(err?.message || 'Failed to load vehicle');
      }
    } else {
      setActiveVehicleDetails(null);
      setVehicleDetailError(null);
    }
    setSelectedVehicleId(vehicleId);
    setActiveTab(tab);
  };

  const login = async (email: string, password: string) => {
    setAuthError(null);
    try {
      const res = await api.auth.login({ email, password });
      setToken(res.token);
      setTokenState(res.token);
      setUser(res.user);
      setIsAuthenticated(true);
      setActiveTab('dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed');
      throw err;
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setAuthError(null);
    try {
      const res = await api.auth.register({ name, email, password });
      setToken(res.token);
      setTokenState(res.token);
      setUser(res.user);
      setIsAuthenticated(true);
      setActiveTab('dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed');
      throw err;
    }
  };

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      const res = await api.auth.loginWithGoogle();
      setToken(res.token);
      setTokenState(res.token);
      setUser(res.user);
      setIsAuthenticated(true);
      setActiveTab('dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'Google Sign-In failed');
      throw err;
    }
  };

  const logout = async () => {
    try {
      await api.auth.logout();
    } catch (err) {
      console.warn('Sign-out issue:', err);
    }
    setTokenState(null);
    setUser(null);
    setIsAuthenticated(false);
    setVehicles([]);
    setAllLogs([]);
    setAllReminders([]);
    setGlobalAlerts(null);
    setSelectedVehicleId(null);
    setActiveVehicleDetails(null);
    setActiveTab('login');
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isSessionLoading,
        authError,
        activeTab,
        selectedVehicleId,
        globalAlerts,
        vehicles,
        activeVehicleDetails,
        vehicleDetailError,
        unitPreference,
        setUnitPreference,
        languagePreference,
        setLanguagePreference,
        currencyPreference,
        setCurrencyPreference,
        t,
        tx,
        themePreference,
        setThemePreference,
        allLogs,
        allReminders,
        logServiceVehicleId,
        openLogService,
        closeLogService,
        refreshAllData,
        navigateTo,
        login,
        register,
        loginWithGoogle,
        logout,
        clearAuthError,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppState must be used inside an AppStateProvider');
  }
  return context;
}
