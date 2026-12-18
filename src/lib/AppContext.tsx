import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { AvailabilityRule, Booking, CreatorProfile } from './types';
import {
  addBlockedDate,
  loadAvailability,
  loadBlockedDates,
  loadBookings,
  loadProfile,
  removeBlockedDate,
  saveProfile as dbSaveProfile,
  saveAvailability as dbSaveAvailability,
} from './db';

const AUTH_KEY = 'creator_session';

interface AppContextValue {
  creatorName: string | null;
  needsProfileSetup: boolean;
  signIn: (name: string) => void;
  completeProfileSetup: () => void;
  signOut: () => void;
  profile: CreatorProfile | null;
  saveProfile: (p: CreatorProfile) => Promise<void>;
  availability: AvailabilityRule[];
  saveAvailability: (rules: AvailabilityRule[]) => Promise<void>;
  blockedDates: string[];
  addBlocked: (date: string) => Promise<void>;
  removeBlocked: (date: string) => Promise<void>;
  bookings: Booking[];
  refreshBookings: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [creatorName, setCreatorName] = useState<string | null>(() =>
    localStorage.getItem(AUTH_KEY)
  );
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [availability, setAvailability] = useState<AvailabilityRule[]>([]);
  const [blockedDates, setBlockedDates] = useState<string[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  const refreshBookings = useCallback(async () => {
    setBookings(await loadBookings());
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [p, a, b] = await Promise.all([loadProfile(), loadAvailability(), loadBlockedDates()]);
        setProfile(p);
        setAvailability(a);
        setBlockedDates(b);
        await refreshBookings();
      } catch (e) {
        console.error('Failed to load app data', e);
      }
    })();
  }, [refreshBookings]);

  const signIn = useCallback((name: string) => {
    localStorage.setItem(AUTH_KEY, name);
    setCreatorName(name);
    setNeedsProfileSetup(true);
  }, []);

  const completeProfileSetup = useCallback(() => {
    setNeedsProfileSetup(false);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    setCreatorName(null);
    setNeedsProfileSetup(false);
  }, []);

  const saveProfile = useCallback(async (p: CreatorProfile) => {
    await dbSaveProfile(p);
    setProfile(p);
  }, []);

  const saveAvailability = useCallback(async (rules: AvailabilityRule[]) => {
    await dbSaveAvailability(rules);
    setAvailability(rules);
  }, []);

  const addBlocked = useCallback(async (date: string) => {
    await addBlockedDate(date);
    setBlockedDates((prev) => (prev.includes(date) ? prev : [...prev, date].sort()));
  }, []);

  const removeBlocked = useCallback(async (date: string) => {
    await removeBlockedDate(date);
    setBlockedDates((prev) => prev.filter((d) => d !== date));
  }, []);

  return (
    <AppContext.Provider
      value={{
        creatorName,
        needsProfileSetup,
        signIn,
        completeProfileSetup,
        signOut,
        profile,
        saveProfile,
        availability,
        saveAvailability,
        blockedDates,
        addBlocked,
        removeBlocked,
        bookings,
        refreshBookings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
