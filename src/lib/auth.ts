import { supabase } from './supabase';
import type { AuthMethod, CreatorAccount } from './types';

export interface AccountState {
  exists: boolean;
  account?: CreatorAccount;
}

export async function getCreatorAccount(): Promise<AccountState> {
  const { data, error } = await supabase.from('creator_auth').select('*').eq('id', 1).maybeSingle();
  if (error) throw error;
  if (!data) return { exists: false };
  return {
    exists: true,
    account: {
      identifier: data.identifier,
      identifier_type: data.identifier_type,
      full_name: data.full_name,
      password_hash: data.password_hash,
    },
  };
}

export async function hashPassword(password: string, salt?: string): Promise<string> {
  const s = salt ?? crypto.randomUUID().replace(/-/g, '');
  const data = new TextEncoder().encode(s + password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${s}:${hex}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt] = stored.split(':');
  const hash = await hashPassword(password, salt);
  return hash === stored;
}

export async function createCreatorAccount(input: {
  identifier: string;
  identifier_type: AuthMethod;
  full_name: string;
  password: string;
}): Promise<void> {
  const password_hash = await hashPassword(input.password);
  const { error } = await supabase.from('creator_auth').upsert(
    {
      id: 1,
      identifier: input.identifier,
      identifier_type: input.identifier_type,
      full_name: input.full_name,
      password_hash,
    },
    { onConflict: 'id' }
  );
  if (error) throw error;
}

export async function authenticateCreator(identifier: string, password: string): Promise<boolean> {
  const state = await getCreatorAccount();
  if (!state.exists || !state.account) return false;
  if (state.account.identifier.toLowerCase() !== identifier.toLowerCase()) return false;
  return verifyPassword(password, state.account.password_hash);
}
