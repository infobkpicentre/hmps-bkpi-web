"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Mail,
  MapPin,
  AtSign,
  Phone,
  Heart,
  ExternalLink,
} from "lucide-react";
import { initialOrgProfile } from "@/data/mockData";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { normalizeWaNumber } from "@/lib/whatsapp";

interface ContactLinks {
  address: string;
  maps_url: string;
  email: string;
  instagram: string;
  instagram_url: string;
  whatsapp: string;
  whatsapp_url: string;
}

function toExternalHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export default function Footer() {
  const configured = isSupabaseConfigured();
  const [contact, setContact] = useState<ContactLinks>({
    address: initialOrgProfile.contact.address,
    maps_url: "",
    email: initialOrgProfile.contact.email,
    instagram: initialOrgProfile.contact.instagram,
    instagram_url: "",
    whatsapp: initialOrgProfile.contact.whatsapp,
    whatsapp_url: "",
  });

  useEffect(() => {
    if (!configured) return;

    const loadContact = async () => {
      try {
        const res = await fetch("/api/site-settings", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (json.kontak && typeof json.kontak === "object") {
          const k = json.kontak as Record<string, string>;
          setContact((prev) => ({
            address: k.address || prev.address,
            maps_url: k.maps_url ?? prev.maps_url,
            email: k.email || prev.email,
            instagram: k.instagram || prev.instagram,
            instagram_url: k.instagram_url ?? prev.instagram_url,
            whatsapp: k.whatsapp || prev.whatsapp,
            whatsapp_url: k.whatsapp_url ?? prev.whatsapp_url,
          }));
        }
      } catch {
        // Pertahankan kontak default jika jaringan gagal
      }
    };

    loadContact();
  }, [configured]);

  const mapsHref = toExternalHref(contact.maps_url);
  const igHref = toExternalHref(contact.instagram_url);
  const waHref = contact.whatsapp_url.trim()
    ? toExternalHref(contact.whatsapp_url)
    : normalizeWaNumber(contact.whatsapp)
    ? `https://wa.me/${normalizeWaNumber(contact.whatsapp)}`
    : "";

  return (
    <footer className="bg-emerald-950 text-emerald-50 border-t-4 border-amber-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Info */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 rounded-full overflow-hidden ring-2 ring-emerald-400/40 bg-white">
                <Image
                  src="/images/logo-hmps-bkpi.jpg"
                  alt="Logo HMPS BKPI"
                  fill
                  className="object-cover"
                  sizes="48px"
                />
              </div>
              <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-white p-1">
                <Image
                  src="/images/logo-ibn.jpg"
                  alt="Logo Universitas IBN Tegal"
                  fill
                  className="object-contain p-1"
                  sizes="48px"
                />
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-white tracking-tight">
                  HMPS BKPI
                </h3>
                <p className="text-xs text-amber-300 font-semibold">
                  {initialOrgProfile.university}
                </p>
              </div>
            </div>
            <p className="text-sm text-emerald-100/80 leading-relaxed max-w-md">
              {initialOrgProfile.description}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-900/80 border border-emerald-800 text-xs text-amber-300 font-medium">
              <span>{initialOrgProfile.period}</span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-4">
            <h4 className="font-bold text-sm uppercase tracking-wider text-amber-300">
              Navigasi Cepat
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-emerald-100/80 hover:text-white transition-colors"
                >
                  Beranda &amp; Profil
                </Link>
              </li>
              <li>
                <Link
                  href="/#visi-misi"
                  className="text-emerald-100/80 hover:text-white transition-colors"
                >
                  Visi &amp; Misi Organisasi
                </Link>
              </li>
              <li>
                <Link
                  href="/#pengurus"
                  className="text-emerald-100/80 hover:text-white transition-colors"
                >
                  Struktur Pengurus Inti
                </Link>
              </li>
              <li>
                <Link
                  href="/konseling"
                  className="text-emerald-100/80 hover:text-white transition-colors"
                >
                  Layanan Konseling Sebaya
                </Link>
              </li>
              <li>
                <Link
                  href="/angket"
                  className="text-emerald-100/80 hover:text-white transition-colors"
                >
                  Angket Kesehatan Mental
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="text-emerald-100/80 hover:text-white transition-colors"
                >
                  Preview Dashboard Admin
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-4 space-y-4">
            <h4 className="font-bold text-sm uppercase tracking-wider text-amber-300">
              Hubungi Kami
            </h4>
            <ul className="space-y-3 text-sm text-emerald-100/85">
              <li className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                {mapsHref ? (
                  <a
                    href={mapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-amber-300 transition-colors inline-flex items-start gap-1.5 group"
                  >
                    <span>{contact.address}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1 text-amber-300/80 group-hover:text-amber-300" />
                  </a>
                ) : (
                  <span>{contact.address}</span>
                )}
              </li>
              <li className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-amber-300 shrink-0" />
                <a
                  href={`mailto:${contact.email}`}
                  className="hover:text-amber-300 transition-colors"
                >
                  {contact.email}
                </a>
              </li>
              <li className="flex items-center gap-3">
                <AtSign className="w-4 h-4 text-amber-300 shrink-0" />
                {igHref ? (
                  <a
                    href={igHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-amber-300 transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>{contact.instagram}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-amber-300/80" />
                  </a>
                ) : (
                  <span>{contact.instagram}</span>
                )}
              </li>
              <li className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-amber-300 shrink-0" />
                {waHref ? (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-amber-300 transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>{contact.whatsapp}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-amber-300/80" />
                  </a>
                ) : (
                  <span>{contact.whatsapp}</span>
                )}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-emerald-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-emerald-200/75">
          <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 text-center sm:text-left">
            <p>
              © 2026 HMPS BKPI Universitas Islam Bakti Negara (IBN) Tegal. All
              rights reserved.
            </p>
            <span className="hidden sm:inline text-emerald-700">•</span>
            <p className="text-[11px] text-emerald-200/65 tracking-wide">
              Developed by{" "}
              <a
                href="https://www.instagram.com/izang_kml/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 transition-colors"
              >
                Izang_kml
              </a>
            </p>
          </div>
          <p className="inline-flex items-center gap-1.5 text-emerald-200/70">
            Dibuat dengan{" "}
            <Heart className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />{" "}
            untuk kesehatan mental mahasiswa
          </p>
        </div>
      </div>
    </footer>
  );
}
