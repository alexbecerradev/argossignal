import type { User } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

function profileFromUser(user: User): Profile {
  const metadata = user.user_metadata ?? {};
  const displayName =
    (typeof metadata.display_name === "string" && metadata.display_name) ||
    (typeof metadata.full_name === "string" && metadata.full_name) ||
    (typeof metadata.name === "string" && metadata.name) ||
    null;
  const avatarUrl =
    (typeof metadata.avatar_url === "string" && metadata.avatar_url) || null;

  return {
    id: user.id,
    email: user.email ?? null,
    display_name: displayName,
    avatar_url: avatarUrl,
    created_at: user.created_at ?? new Date().toISOString(),
  };
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, display_name, avatar_url, created_at")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data) return null;

  return data as Profile;
}

export async function ensureProfileFromUser(user: User): Promise<Profile> {
  const profile = await fetchProfile(user.id);
  if (profile) return profile;

  // Bootstrap race: the auth.users trigger may not have committed yet.
  await new Promise((resolve) => window.setTimeout(resolve, 400));
  const retried = await fetchProfile(user.id);
  if (retried) return retried;

  return profileFromUser(user);
}
