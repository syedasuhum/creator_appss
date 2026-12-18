import { supabase } from './supabase';
import type { AvailabilityRule, Booking, CreatorProfile } from './types';

const DEFAULT_PROFILE: CreatorProfile = {
  full_name: 'Your Name',
  headline: 'Creator',
  bio: '',
  location: '',
  avatar_url: null,
  username: '',
  timezone: 'UTC',
  buffer_minutes: 10,
  call_durations: [
    { minutes: 15, price: 30 },
    { minutes: 30, price: 50 },
    { minutes: 60, price: 90 },
  ],
};

const DEFAULT_AVAILABILITY: AvailabilityRule[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  is_active: weekday >= 1 && weekday <= 5,
  slots: weekday >= 1 && weekday <= 5 ? [{ start: '09:00', end: '17:00' }] : [],
}));

export async function loadProfile(): Promise<CreatorProfile> {
  const { data, error } = await supabase.from('creator_profile').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_PROFILE;
  return {
    full_name: data.full_name ?? DEFAULT_PROFILE.full_name,
    headline: data.headline ?? DEFAULT_PROFILE.headline,
    bio: data.bio ?? '',
    location: data.location ?? '',
    avatar_url: data.avatar_url ?? null,
    username: data.username ?? '',
    timezone: data.timezone ?? 'UTC',
    buffer_minutes: data.buffer_minutes ?? 10,
    call_durations: Array.isArray(data.call_durations) ? data.call_durations : DEFAULT_PROFILE.call_durations,
  };
}

export async function saveProfile(profile: CreatorProfile): Promise<void> {
  const { error } = await supabase
    .from('creator_profile')
    .update({ ...profile, updated_at: new Date().toISOString() })
    .eq('id', 1);
  if (error) throw error;
}

export async function loadAvailability(): Promise<AvailabilityRule[]> {
  const { data, error } = await supabase.from('availability_rules').select('*').order('weekday');
  if (error) throw error;
  if (!data || data.length === 0) return DEFAULT_AVAILABILITY;
  return data.map((row) => ({ weekday: row.weekday, is_active: row.is_active, slots: row.slots ?? [] }));
}

export async function saveAvailability(rules: AvailabilityRule[]): Promise<void> {
  const { error } = await supabase.from('availability_rules').upsert(
    rules.map((r) => ({ weekday: r.weekday, is_active: r.is_active, slots: r.slots })),
    { onConflict: 'weekday' }
  );
  if (error) throw error;
}

export async function loadBlockedDates(): Promise<string[]> {
  const { data, error } = await supabase.from('blocked_dates').select('blocked_date').order('blocked_date');
  if (error) throw error;
  return (data ?? []).map((r) => r.blocked_date);
}

export async function addBlockedDate(date: string): Promise<void> {
  const { error } = await supabase.from('blocked_dates').insert({ blocked_date: date });
  if (error && error.code !== '23505') throw error;
}

export async function removeBlockedDate(date: string): Promise<void> {
  const { error } = await supabase.from('blocked_dates').delete().eq('blocked_date', date);
  if (error) throw error;
}

export async function loadBookings(): Promise<Booking[]> {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .order('booking_date', { ascending: true })
    .order('start_time', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Booking[];
}

export async function createBooking(b: {
  visitor_name: string;
  visitor_email: string;
  visitor_phone: string;
  booking_date: string;
  start_time: string;
  duration_minutes: number;
  purpose: string;
}): Promise<Booking> {
  const { data, error } = await supabase
    .from('bookings')
    .insert({
      visitor_name: b.visitor_name,
      visitor_email: b.visitor_email,
      visitor_phone: b.visitor_phone,
      booking_date: b.booking_date,
      start_time: b.start_time,
      duration_minutes: b.duration_minutes,
      purpose: b.purpose,
      status: 'pending',
    })
    .select()
    .single();
  if (error) throw error;
  return data as Booking;
}

export async function updateBookingStatus(id: string, status: Booking['status']): Promise<void> {
  const { error } = await supabase.from('bookings').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function rescheduleBooking(id: string, booking_date: string, start_time: string): Promise<void> {
  const { error } = await supabase.from('bookings').update({ booking_date, start_time }).eq('id', id);
  if (error) throw error;
}
