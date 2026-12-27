"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { UserProfile } from "@/types/lms";
import { CircleAlert, CircleCheck, Info, WifiOff, X } from "lucide-react";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: "success" | "error" | "info";
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isConfigured: boolean;
  isOnline: boolean;
  refreshProfile: () => Promise<void>;
  /** False when the session is still open, for example without a connection. */
  signOut: () => Promise<boolean>;
  notify: (toast: Omit<ToastMessage, "id">) => void;
}

const TOAST_ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const fetchProfile = useCallback(async (userId: string) => {
    const supabase = createClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, full_name, avatar_seed, daily_goal_kind, daily_goal_target, role, show_on_leaderboard, created_at"
      )
      .eq("id", userId)
      .single();

    if (error) console.error("Profile could not be loaded:", error);
    else setProfile(data as UserProfile);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfile(user.id);
    }
  }, [user, fetchProfile]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const currentUser = data.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        fetchProfile(currentUser.id).finally(() => {
          if (active) setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        fetchProfile(nextUser.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [configured, fetchProfile]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error("Could not sign out:", error);
        notify({ title: "Kamu belum keluar. Periksa koneksimu, lalu coba lagi.", tone: "error" });
        return false;
      }
    }
    setUser(null);
    setProfile(null);
    notify({
      title: "Kamu sudah keluar",
      tone: "info",
    });
    return true;
  }, [notify]);

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      isConfigured: configured,
      isOnline,
      refreshProfile,
      signOut,
      notify,
    }),
    [user, profile, loading, configured, isOnline, refreshProfile, signOut, notify]
  );

  return (
    <AuthContext.Provider value={value}>
      {!isOnline && (
        <p role="alert" className="flex items-center justify-center gap-2 bg-ink px-5 py-2 text-sm text-white">
          <WifiOff className="h-5 w-5 shrink-0" aria-hidden="true" />
          Kamu sedang offline. Progres baru belum tentu tersimpan.
        </p>
      )}

      {children}

      {/* On phones it stays above the bottom navigation. */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-5 bottom-20 z-[60] flex flex-col gap-2 sm:bottom-5 sm:left-auto sm:w-96"
      >
        {toasts.map((toast) => {
          const Icon = TOAST_ICONS[toast.tone ?? "info"];
          return (
            <div
              key={toast.id}
              role={toast.tone === "error" ? "alert" : undefined}
              className="pointer-events-auto flex items-start gap-3 rounded-xl bg-ink py-1 pl-4 pr-1 text-sm text-white"
            >
              <Icon className="mt-3 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1 py-3">
                <p className="font-semibold">{toast.title}</p>
                {toast.description && <p>{toast.description}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/10 focus-visible:outline-white"
                aria-label="Tutup pemberitahuan"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
