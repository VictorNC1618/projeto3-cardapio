'use client';

import { createContext, useContext } from 'react';
import { Business, Profile, PlanFeatures } from '@/lib/types/database';

export interface DashboardContextType {
  business: Business;
  profile: Profile;
  planFeatures: PlanFeatures;
  refreshBusiness: () => Promise<void>;
}

export const DashboardContext = createContext<DashboardContextType | null>(null);

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardLayout');
  return ctx;
}
