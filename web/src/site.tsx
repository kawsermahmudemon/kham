import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { CATALOGUE, type Listed } from '../../shared/catalogue.js';
import { ROUTES, type Route } from '../../shared/routes.js';
import { NO_SITE, ratesOf, type Fix, type Site } from '../../shared/site.js';
import { api } from './api.js';
import { remember } from './App.js';

const kept = (): Site => { try { return { ...NO_SITE, ...JSON.parse(remember('site') ?? '{}') as Partial<Site> }; } catch { return NO_SITE; } };
const SiteContext = createContext<{ site: Site; reload: () => Promise<void> }>({ site: NO_SITE, reload: async () => {} });

/** The vacancies and the owner's settings. The last copy is kept, so the page opens on a bad connection too. */
export function useSiteLoader() {
  const [site, setSite] = useState<Site>(kept);
  const reload = useCallback(async () => {
    try { const s = await api<Site>('GET', '/site'); remember('site', JSON.stringify(s)); setSite({ ...NO_SITE, ...s }); } catch { /* the kept copy stays */ }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return useMemo(() => ({ site, reload }), [site, reload]);
}
export const SiteProvider = ({ value, children }: { value: ReturnType<typeof useSiteLoader>; children: ReactNode }) => <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
export const useSite = () => useContext(SiteContext);
export const useRates = () => { const { site } = useSite(); return useMemo(() => ratesOf(site.settings), [site.settings]); };

const repaired = (c: Listed, f: Fix | undefined): Listed => (f ? { ...c, ...(f.opens && { opens: f.opens }), ...(f.deadline && { deadline: { day: f.deadline, clock: f.clock }, expected: undefined }), ...(f.checked && { checked: f.checked }) } : c);
/** The lists with the editors' corrections in them. */
export function useLists(): { scholarships: Listed[]; routes: Route[] } {
  const { fixes } = useSite().site;
  return useMemo(() => ({
    scholarships: CATALOGUE.filter((c) => !fixes[c.id]?.hidden).map((c) => repaired(c, fixes[c.id])),
    routes: ROUTES.filter((r) => !fixes[`w:${r.id}`]?.hidden).map((r) => ({ ...r, checked: fixes[`w:${r.id}`]?.checked ?? r.checked })),
  }), [fixes]);
}
