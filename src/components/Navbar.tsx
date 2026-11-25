"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  X,
  HeartHandshake,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Home,
  LogIn,
  LogOut,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizeRole } from "@/lib/supabase/role";
import type { UserRole } from "@/lib/supabase/types";

const baseNavLinks = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/konseling", label: "Konseling", icon: HeartHandshake },
  { href: "/dashboard-klien", label: "Riwayat Saya", icon: ClipboardList },
  { href: "/angket", label: "Angket", icon: ClipboardCheck },
  { href: "/konselor", label: "Panel Konselor", icon: UserCheck },
  { href: "/admin", label: "Admin", icon: LayoutDashboard },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authUser, setAuthUser] = useState<{
    nama: string;
    role: UserRole;
  } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    let cancelled = false;

    const loadProfile = async (
      userId: string,
      fallbackEmail?: string,
      metaRole?: unknown
    ) => {
      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("nama, role")
        .eq("id", userId)
        .maybeSingle();

      if (profileError) {
        console.error("[Navbar] Error membaca role dari tabel profiles:", {
          code: profileError.code,
          message: profileError.message,
          details: profileError.details,
          hint: profileError.hint,
          userId,
        });
      }

      let resolvedNama = data?.nama;
      let resolvedRole = normalizeRole(data?.role);

      // Jika query langsung gagal atau kosong, ambil real-time dari server (/api/auth/me)
      if (!resolvedRole) {
        try {
          const res = await fetch("/api/auth/me", { cache: "no-store" });
          if (res.ok) {
            const json = await res.json();
            if (json.profileQueryError) {
              console.error(
                "[Navbar] Error profiles dari server:",
                json.profileQueryError
              );
            }
            resolvedRole = normalizeRole(json.role);
            resolvedNama = resolvedNama || json.profile?.nama;
          }
        } catch (err) {
          console.error("[Navbar] Gagal memanggil /api/auth/me:", err);
        }
      }

      if (!resolvedRole) {
        resolvedRole = normalizeRole(metaRole) ?? "klien";
      }

      if (!cancelled) {
        setAuthUser({
          nama: resolvedNama || fallbackEmail?.split("@")[0] || "Pengguna",
          role: resolvedRole,
        });
      }
    };

    // Selalu sinkronisasi role secara real-time saat mount & saat perpindahan halaman (pathname)
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        loadProfile(
          user.id,
          user.email,
          user.app_metadata?.role ?? user.user_metadata?.role
        );
      } else if (!cancelled) {
        setAuthUser(null);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadProfile(
          session.user.id,
          session.user.email,
          session.user.app_metadata?.role ?? session.user.user_metadata?.role
        );
      } else if (!cancelled) {
        setAuthUser(null);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [pathname]);

  const handleLogout = async () => {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthUser(null);
    router.refresh();
    router.push("/login");
  };

  // Jika user sudah login, tampilkan hanya link sesuai role agar rapi & aman
  const visibleLinks = authUser
    ? baseNavLinks.filter((item) => {
        if (item.href === "/admin") return authUser.role === "admin";
        if (item.href === "/konselor")
          return authUser.role === "konselor" || authUser.role === "admin";
        if (item.href === "/dashboard-klien")
          return authUser.role === "klien" || authUser.role === "admin";
        return true;
      })
    : baseNavLinks;

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-emerald-100/80 shadow-[0_2px_16px_-6px_rgba(6,78,59,0.06)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 py-2.5">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-3 group shrink-0">
            <div className="flex items-center -space-x-1.5">
              <div className="relative w-10 h-10 rounded-full overflow-hidden ring-2 ring-emerald-500/30 bg-white shadow-sm group-hover:scale-105 transition-transform">
                <Image
                  src="/images/logo-hmps-bkpi.jpg"
                  alt="Logo HMPS BKPI IBN Tegal"
                  fill
                  className="object-cover"
                  sizes="40px"
                />
              </div>
              <div className="relative w-9 h-9 rounded-full overflow-hidden ring-2 ring-amber-400/50 bg-white shadow-sm p-0.5">
                <Image
                  src="/images/logo-ibn.jpg"
                  alt="Logo Universitas IBN Tegal"
                  fill
                  className="object-contain p-0.5"
                  sizes="36px"
                />
              </div>
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-emerald-950">
                  HMPS <span className="text-emerald-600">BKPI</span>
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
                  IBN Tegal
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium hidden xl:block">
                Bimbingan &amp; Konseling Pendidikan Islam
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {visibleLinks.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
                      : "text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/50"
                  }`}
                >
                  <item.icon
                    className={`w-4 h-4 ${
                      isActive ? "text-emerald-600" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Auth & CTA */}
          <div className="hidden lg:flex items-center gap-2.5">
            {authUser ? (
              <div className="flex items-center gap-2">
                <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                  <span className="font-bold text-emerald-950">
                    {authUser.nama}
                  </span>
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-md bg-amber-300 text-emerald-950 text-[10px] font-extrabold uppercase">
                    {authUser.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar
                </button>
              </div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300/80 text-sm font-bold transition-colors"
                >
                  <LogIn className="w-4 h-4 text-amber-600" />
                  Masuk
                </Link>
                <Link
                  href="/konseling"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm shadow-emerald-600/20 transition-all hover:-translate-y-0.5"
                >
                  <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" />
                  Ajukan Konseling
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="lg:hidden inline-flex items-center justify-center p-2.5 rounded-xl text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            {mobileOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-emerald-100 px-4 pt-2 pb-5 shadow-lg">
          <div className="space-y-1">
            {visibleLinks.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <item.icon
                    className={`w-4 h-4 ${
                      isActive ? "text-emerald-600" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-2">
            {authUser ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  handleLogout();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm font-bold"
              >
                <LogOut className="w-4 h-4" />
                Keluar ({authUser.nama})
              </button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-400 text-emerald-950 text-sm font-extrabold"
              >
                <LogIn className="w-4 h-4" />
                Masuk / Daftar Akun
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
