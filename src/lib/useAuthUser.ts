"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { AuthUser } from "@/lib/types";

function mapSupabaseUser(user: User | null): AuthUser | null {
  if (!user) return null;
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const fallbackName = user.email ? user.email.split("@")[0] : "Student";

  return {
    id: user.id,
    name: metaName || fallbackName,
    email: user.email || "",
  };
}

export function useAuthUser() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (!active) return;

      const mapped = mapSupabaseUser(data.user ?? null);
      if (mapped) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, email")
          .eq("id", mapped.id)
          .maybeSingle();

        if (!active) return;
        setUser({
          id: mapped.id,
          name: profile?.full_name || mapped.name,
          email: profile?.email || mapped.email,
        });
      } else {
        setUser(null);
      }

      setLoading(false);
    }

    void loadUser();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        setUser(mapSupabaseUser(session?.user ?? null));
        setLoading(false);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return { user, loading };
}

export async function signOutUser() {
  const supabase = createClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
