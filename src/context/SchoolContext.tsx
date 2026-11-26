import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiGet } from '../lib/api';
import type { SiteSettings } from '../lib/types';

interface SchoolContextValue {
  settings: SiteSettings | null;
  loading: boolean;
  error: string | null;
  refreshSettings: () => Promise<void>;
}

const SchoolContext = createContext<SchoolContextValue>({
  settings: null,
  loading: true,
  error: null,
  refreshSettings: async () => {},
});

export function SchoolProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshSettings = useCallback(async () => {
    try {
      setError(null);
      const data = await apiGet<{ settings: SiteSettings }>('/api/public/settings');
      setSettings(data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat informasi sekolah.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  return (
    <SchoolContext.Provider value={{ settings, loading, error, refreshSettings }}>
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool() {
  return useContext(SchoolContext);
}
