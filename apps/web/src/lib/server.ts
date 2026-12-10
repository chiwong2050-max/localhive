import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import sql from '@/app/api/utils/sql';

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  image: string | null;
  emailVerified: boolean;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) return null;
    return session.user as SessionUser;
  } catch {
    return null;
  }
}

export type Profile = {
  id: string;
  display_name: string;
  bio: string;
  avatar_url: string | null;
  suburb: string;
  state_region: string;
  country: string;
  postcode: string;
  latitude: number | null;
  longitude: number | null;
  interests: string[];
  verification_level: string;
  is_organisation: boolean;
  profile_visibility: string;
  max_visibility_km: number;
  show_distance: boolean;
  role: string;
  is_suspended: boolean;
  is_paused: boolean;
  onboarded: boolean;
};

export async function getProfile(userId: string): Promise<Profile | null> {
  const rows = await sql`SELECT * FROM profiles WHERE id = ${userId} LIMIT 1`;
  return (rows[0] as Profile) ?? null;
}

export async function getFullUser(): Promise<{ user: SessionUser; profile: Profile } | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const profile = await getProfile(user.id);
  if (!profile) return null;
  return { user, profile };
}

/** Haversine distance in km between a point and a table's latitude/longitude columns. */
export function haversineKm(lat: number, lng: number, latCol: string, lngCol: string): string {
  return `(6371 * acos(least(1, greatest(-1,
    cos(radians(${lat})) * cos(radians(${latCol})) * cos(radians(${lngCol}) - radians(${lng}))
    + sin(radians(${lat})) * sin(radians(${latCol}))
  ))))`;
}
