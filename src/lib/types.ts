export interface CallDuration {
  minutes: number;
  price: number;
}

export interface TimeSlot {
  start: string;
  end: string;
}

export interface CreatorProfile {
  full_name: string;
  headline: string;
  bio: string;
  location: string;
  avatar_url: string | null;
  username: string;
  timezone: string;
  buffer_minutes: number;
  call_durations: CallDuration[];
}

export type BookingStatus = 'pending' | 'accepted' | 'rejected' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  visitor_name: string;
  visitor_email: string;
  visitor_phone: string;
  booking_date: string;
  start_time: string;
  duration_minutes: number;
  purpose: string;
  status: BookingStatus;
  created_at: string;
}

export interface AvailabilityRule {
  weekday: number;
  is_active: boolean;
  slots: TimeSlot[];
}

export type AuthMethod = 'email' | 'mobile';

export type AuthMode = 'signin' | 'signup';

export interface CreatorAccount {
  identifier: string;
  identifier_type: AuthMethod;
  full_name: string;
  password_hash: string;
}
