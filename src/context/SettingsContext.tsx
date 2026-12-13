import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';
export type TempUnit = 'C' | 'F';

export type Palette = {
  background: string;
  card: string;
  text: string;
  subtext: string;
  primary: string;
  border: string;
  danger: string;
};

const LIGHT: Palette = {
  background: '#f2f7fd',
  card: '#ffffff',
  text: '#222222',
  subtext: '#666666',
  primary: '#208AEF',
  border: '#dddddd',
  danger: '#d33333',
};

const DARK: Palette = {
  background: '#0f172a',
  card: '#1e293b',
  text: '#f1f5f9',
  subtext: '#94a3b8',
  primary: '#4da3ff',
  border: '#334155',
  danger: '#ff6b6b',
};

type SettingsContextType = {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  unit: TempUnit;
  setUnit: (unit: TempUnit) => void;
  alertsEnabled: boolean;
  setAlertsEnabled: (value: boolean) => void;
  colors: Palette;
  isDark: boolean;
  formatTemp: (celsius: number) => string;
  formatWind: (kmh: number) => string;
};

const STORAGE_KEY = 'weather-settings';

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const [unit, setUnit] = useState<TempUnit>('C');
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [ready, setReady] = useState(false);

  // Load saved settings once
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.themeMode) setThemeMode(saved.themeMode);
          if (saved.unit) setUnit(saved.unit);
          if (typeof saved.alertsEnabled === 'boolean') setAlertsEnabled(saved.alertsEnabled);
        }
      } catch {
        // use defaults
      }
      setReady(true);
    })();
  }, []);

  // Save settings whenever they change
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ themeMode, unit, alertsEnabled })).catch(
      () => {}
    );
  }, [themeMode, unit, alertsEnabled, ready]);

  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const colors = isDark ? DARK : LIGHT;

  const formatTemp = (celsius: number) =>
    unit === 'C' ? `${Math.round(celsius)}°C` : `${Math.round((celsius * 9) / 5 + 32)}°F`;

  const formatWind = (kmh: number) =>
    unit === 'C' ? `${kmh} km/h` : `${Math.round(kmh * 0.621371 * 10) / 10} mph`;

  return (
    <SettingsContext.Provider
      value={{
        themeMode,
        setThemeMode,
        unit,
        setUnit,
        alertsEnabled,
        setAlertsEnabled,
        colors,
        isDark,
        formatTemp,
        formatWind,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used inside a SettingsProvider');
  return context;
}