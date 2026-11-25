"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogIn,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getDashboardPathByRole, normalizeRole } from "@/lib/supabase/role";
import type { UserRole } from "@/lib/supabase/types";

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [mode, setMode] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nama, setNama] = useState("");
  const [nim, setNim] = useState("");
  const [semester, setSemester] = useState("Semester 3");

  const configured = isSupabaseConfigured();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase belum dikonfigurasi. Silakan isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY pada file .env.local terlebih dahulu."
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(
          error.message === "Invalid login credentials"
            ? "Email atau kata sandi tidak sesuai. Silakan periksa kembali."
            : error.message
        );
        return;
      }

      if (data.user) {
        // 1. Ambil role secara real-time dari tabel profiles berdasarkan user.id
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role, nama")
          .eq("id", data.user.id)
          .maybeSingle();

        if (profileError) {
          console.error(
            "[Login] Error membaca role dari tabel profiles:",
            {
              code: profileError.code,
              message: profileError.message,
              details: profileError.details,
              hint: profileError.hint,
              userId: data.user.id,
            }
          );
        }

        let resolvedRole: UserRole | null = normalizeRole(profile?.role);

        // 2. Jika query client gagal (misal RLS error) atau belum terbaca,
        //    verifikasi langsung ke server (/api/auth/me) secara real-time (no-store)
        if (!resolvedRole) {
          try {
            const meRes = await fetch("/api/auth/me", { cache: "no-store" });
            if (meRes.ok) {
              const meJson = await meRes.json();
              if (meJson.profileQueryError) {
                console.error(
                  "[Login] Error query profiles di server:",
                  meJson.profileQueryError
                );
              }
              resolvedRole = normalizeRole(meJson.role);
            }
          } catch (fetchErr) {
            console.error("[Login] Gagal memanggil /api/auth/me:", fetchErr);
          }
        }

        // 3. Cek metadata JWT jika profiles masih belum tersedia
        if (!resolvedRole) {
          resolvedRole =
            normalizeRole(data.user.app_metadata?.role) ??
            normalizeRole(data.user.user_metadata?.role);
        }

        if (!resolvedRole) {
          console.error(
            "[Login] Role pengguna tidak ditemukan di tabel profiles maupun metadata.",
            { userId: data.user.id, profile }
          );
          setErrorMessage(
            profileError
              ? `Gagal membaca role dari tabel profiles: ${profileError.message}. Cek Console browser untuk detail.`
              : "Data profil/role Anda belum ditemukan di tabel profiles Supabase."
          );
          return;
        }

        // 4. Redirect penuh (hard navigation) agar cookie sesi terbaru langsung terbaca oleh middleware.ts
        if (resolvedRole === "admin") {
          window.location.assign("/admin");
          return;
        }

        if (resolvedRole === "konselor") {
          window.location.assign("/konselor");
          return;
        }

        const target =
          nextPath &&
          nextPath.startsWith("/") &&
          !nextPath.startsWith("/admin") &&
          !nextPath.startsWith("/konselor")
            ? nextPath
            : getDashboardPathByRole(resolvedRole);

        window.location.assign(target);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setErrorMessage(
        "Supabase belum dikonfigurasi. Silakan isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY pada file .env.local terlebih dahulu."
      );
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Kata sandi minimal terdiri dari 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            nama: nama.trim(),
            nim_atau_nidn: nim.trim(),
            gelar_atau_semester: semester,
          },
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      // Jika email confirmation dinonaktifkan di Supabase, sesi langsung terbentuk
      if (data.session) {
        router.refresh();
        router.push("/konseling");
      } else {
        setSuccessMessage(
          "Pendaftaran berhasil! Profil Anda otomatis tercatat sebagai Klien di tabel profiles. Silakan cek email untuk verifikasi atau langsung masuk."
        );
        setMode("login");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] bg-gradient-to-b from-emerald-50/70 via-white to-slate-50 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-md w-full space-y-6">
        {/* Card */}
        <div className="bg-white rounded-[2rem] border border-emerald-100 shadow-xl shadow-emerald-900/5 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 p-7 text-white text-center relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-amber-400/20 blur-2xl pointer-events-none" />
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="relative w-12 h-12 rounded-full overflow-hidden ring-2 ring-white/80 bg-white">
                <Image
                  src="/images/logo-hmps-bkpi.jpg"
                  alt="Logo HMPS BKPI"
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              </div>
              <div className="relative w-12 h-12 rounded-2xl overflow-hidden ring-2 ring-amber-300 bg-white p-1">
                <Image
                  src="/images/logo-ibn.jpg"
                  alt="Logo Universitas IBN"
                  fill
                  className="object-contain p-1"
                  sizes="48px"
                />
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Portal Akun HMPS BKPI
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1">
              Masuk sebagai Mahasiswa (Klien), Konselor, atau Admin
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            {/* Mode Switcher Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMessage(null);
                }}
                className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === "login"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-emerald-800"
                }`}
              >
                <LogIn className="w-4 h-4" />
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMessage(null);
                }}
                className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === "register"
                    ? "bg-amber-400 text-emerald-950 shadow-xs"
                    : "text-slate-600 hover:text-amber-900"
                }`}
              >
                <UserPlus className="w-4 h-4" />
                Daftar Mahasiswa
              </button>
            </div>

            {!configured && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                <p className="font-bold">Mode Pratinjau (.env.local belum diisi)</p>
                <p className="text-amber-900/80 leading-relaxed">
                  Salin <code>.env.local.example</code> menjadi{" "}
                  <code>.env.local</code> dan jalankan <code>schema.sql</code> di
                  Supabase untuk mengaktifkan login &amp; proteksi rute penuh.
                </p>
              </div>
            )}

            {nextPath && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Silakan masuk untuk melanjutkan ke halaman{" "}
                  <strong>{nextPath}</strong>.
                </span>
              </div>
            )}

            {errorMessage && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            {mode === "login" ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Alamat Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@ibntegal.ac.id"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Kata Sandi *
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Memverifikasi Sesi...
                    </>
                  ) : (
                    <>
                      Masuk Sekarang
                      <ArrowRight className="w-4 h-4 text-amber-300" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nama Lengkap Mahasiswa *
                  </label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Aisyah Putri Rahmadani"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      NIM *
                    </label>
                    <input
                      type="text"
                      required
                      value={nim}
                      onChange={(e) => setNim(e.target.value)}
                      placeholder="241103018"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Semester
                    </label>
                    <select
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-emerald-500"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={`Semester ${s}`}>
                          Semester {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email Aktif *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="mahasiswa@student.ibntegal.ac.id"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Buat Kata Sandi (Min. 6 Karakter) *
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:bg-amber-200 text-emerald-950 font-extrabold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Mendaftarkan Akun...
                    </>
                  ) : (
                    <>
                      Daftar Akun Klien
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                  Akun dosen &amp; konselor sebaya dibuat khusus oleh pengurus
                  melalui Dashboard Admin.
                </p>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          Kembali ke{" "}
          <Link
            href="/"
            className="font-bold text-emerald-700 hover:underline"
          >
            Beranda HMPS BKPI
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm font-semibold text-emerald-700">
          Memuat halaman autentikasi...
        </div>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
