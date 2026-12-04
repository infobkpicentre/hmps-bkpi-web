"use client";

import { useState, useRef, useEffect } from "react";
import {
  AlertCircle,
  Building2,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  KeyRound,
  Laptop,
  LayoutDashboard,
  Loader2,
  Mail,
  MapPin,
  Megaphone,
  Phone,
  Plus,
  Receipt,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  initialOrgProfile,
  initialCounselingRequests,
  initialQuestionnaires,
  peerCounselors as initialCounselors,
  createAvatarDataUrl,
  LIKERT_OPTIONS,
  type CounselingRequest,
  type CounselingStatus,
  type CounselorCategory,
  type OrganizationProfile,
  type PeerCounselor,
  type Questionnaire,
  type QuestionnaireQuestion,
} from "@/data/mockData";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  getInitialsFromName,
  mapProfileToCounselor,
} from "@/lib/supabase/mappers";
import type {
  CounselingSessionRow,
  JenisKelamin,
  PaymentStatus,
  ProfileRow,
} from "@/lib/supabase/types";
import { normalizeWaNumber } from "@/lib/whatsapp";
import { formatRupiah } from "@/lib/pricing";
import AdminGalleryTab from "@/components/AdminGalleryTab";
import AdminPengurusTab from "@/components/AdminPengurusTab";
import AdminPricingTab from "@/components/AdminPricingTab";
import AdminBrochureTab from "@/components/AdminBrochureTab";
import AdminFaqContactTab from "@/components/AdminFaqContactTab";
import PaymentProofModal from "@/components/PaymentProofModal";

type AdminTab =
  | "konseling"
  | "konselor"
  | "tarif"
  | "pengurus"
  | "galeri"
  | "brosur"
  | "faq"
  | "profil"
  | "builder";

export default function AdminDashboardPage() {
  const configured = isSupabaseConfigured();
  const [activeTab, setActiveTab] = useState<AdminTab>("konselor");

  // 1. State Pengajuan Konseling & Modal Bukti Bayar
  const [requests, setRequests] = useState<CounselingRequest[]>(
    initialCounselingRequests
  );
  const [statusFilter, setStatusFilter] = useState<"Semua" | CounselingStatus>(
    "Semua"
  );
  const [proofModalReq, setProofModalReq] = useState<CounselingRequest | null>(
    null
  );

  // 2. State Manajemen Konselor
  const [counselors, setCounselors] =
    useState<PeerCounselor[]>(initialCounselors);
  const [counselorFilter, setCounselorFilter] = useState<
    "Semua" | CounselorCategory
  >("Semua");
  const [editingCounselorId, setEditingCounselorId] = useState<string | null>(
    null
  );
  const [cName, setCName] = useState("");
  const [cNimNidn, setCNimNidn] = useState("");
  const [cNoWa, setCNoWa] = useState("");
  const [cEmail, setCEmail] = useState("");
  const [cPassword, setCPassword] = useState("KonselorBKPI2026!");
  const [cKategori, setCKategori] = useState<CounselorCategory>("Dosen");
  const [cJenisKelamin, setCJenisKelamin] = useState<JenisKelamin>("Laki-laki");
  const [cGelarSemester, setCGelarSemester] = useState("");
  const [cSpesialisasi, setCSpesialisasi] = useState("");
  const [cSchedule, setCSchedule] = useState("Senin & Rabu • 13.00 – 16.00 WIB");
  const [cFotoPreviewUrl, setCFotoPreviewUrl] = useState("");
  const [selectedFotoFile, setSelectedFotoFile] = useState<File | null>(null);
  const [cFotoFileName, setCFotoFileName] = useState("");
  const [cIsActive, setCIsActive] = useState(true);
  const [submittingCounselor, setSubmittingCounselor] = useState(false);
  const [counselorToast, setCounselorToast] = useState<string | null>(null);
  const [counselorError, setCounselorError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const counselorFormRef = useRef<HTMLDivElement>(null);

  // 3. State Kelola Konten Profil
  const [profile, setProfile] =
    useState<OrganizationProfile>(initialOrgProfile);
  const [newMission, setNewMission] = useState("");
  const [profileSavedToast, setProfileSavedToast] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  // 4. State Form Builder Angket
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>(
    initialQuestionnaires
  );
  const [builderTitle, setBuilderTitle] = useState(
    "Survei Kebutuhan Program Kerja & Kesehatan Mental"
  );
  const [builderCategory, setBuilderCategory] = useState("Kesehatan Mental");
  const [builderMinutes, setBuilderMinutes] = useState(4);
  const [builderDesc, setBuilderDesc] = useState(
    "Angket evaluasi rutin untuk mengetahui kebutuhan pendampingan mahasiswa BKPI semester berjalan."
  );
  const [builderQuestions, setBuilderQuestions] = useState<
    QuestionnaireQuestion[]
  >([
    {
      id: "new-q-1",
      text: "Saya merasa program pendampingan dari HMPS BKPI mudah diakses saat dibutuhkan.",
      aspect: "Aksesibilitas Layanan",
    },
    {
      id: "new-q-2",
      text: "Saya membutuhkan workshop rutin terkait manajemen stres dan public speaking.",
      aspect: "Kebutuhan Program",
    },
  ]);
  const [draftQuestionText, setDraftQuestionText] = useState("");
  const [draftQuestionAspect, setDraftQuestionAspect] = useState("");
  const [builderSavedToast, setBuilderSavedToast] = useState(false);
  const [builderError, setBuilderError] = useState<string | null>(null);

  // Sinkronisasi data awal dari API server-side (/api/admin/content) ketika Supabase aktif
  useEffect(() => {
    if (!configured) return;

    const loadSupabaseAdminData = async () => {
      try {
        const res = await fetch("/api/admin/content", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();

        const counselorRows = json.counselors as ProfileRow[] | undefined;
        if (counselorRows && counselorRows.length > 0) {
          setCounselors(
            counselorRows.map((r) => mapProfileToCounselor(r, true))
          );
        }

        const sessionRows = json.sessions as CounselingSessionRow[] | undefined;
        if (sessionRows && sessionRows.length > 0) {
          const mapped: CounselingRequest[] = sessionRows.map((s) => ({
            id: s.id,
            studentName: s.klien?.nama ?? "Mahasiswa",
            nim: s.klien?.nim_atau_nidn ?? "-",
            semester: s.klien?.gelar_atau_semester ?? "-",
            noWaKlien: s.no_wa_klien || s.klien?.no_wa || "-",
            counselorId: s.konselor_id,
            counselorName: s.konselor?.nama ?? "Konselor",
            date: s.tanggal,
            timeSlot: s.jam,
            method: s.metode,
            topic: s.topik ?? "Konseling Umum",
            concern: s.keluhan,
            lokasiAtauLink: s.lokasi_atau_link ?? "",
            catatanKonselor: s.catatan_konselor ?? "",
            nominalBayar: s.nominal_bayar ?? 0,
            buktiBayarUrl: s.bukti_bayar_url ?? null,
            statusPembayaran: s.status_pembayaran ?? "Gratis",
            status: s.status,
            createdAt: new Date(s.created_at).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            }),
          }));
          setRequests(mapped);
        }

        const orgContent = json.orgContent;
        if (orgContent) {
          setProfile((prev) => ({
            ...prev,
            name: orgContent.nama_organisasi ?? prev.name,
            period: orgContent.periode_kabinet ?? prev.period,
            tagline: orgContent.tagline ?? prev.tagline,
            description: orgContent.deskripsi ?? prev.description,
            vision: orgContent.visi ?? prev.vision,
            missions: Array.isArray(orgContent.misi)
              ? orgContent.misi
              : prev.missions,
          }));
        }

        const qRows = json.questionnaires as
          | Array<{
              id: string;
              judul: string;
              kategori: string;
              deskripsi: string | null;
              estimasi_menit: number | null;
              is_active: boolean;
              questions?: Array<{
                id: string;
                aspek: string;
                pertanyaan: string;
                urutan: number;
              }>;
            }>
          | undefined;

        if (qRows && qRows.length > 0) {
          const mappedQ: Questionnaire[] = qRows.map((q) => ({
            id: q.id,
            title: q.judul,
            shortTitle: q.judul.slice(0, 28),
            category: q.kategori,
            description: q.deskripsi ?? "",
            estimatedMinutes: q.estimasi_menit ?? 4,
            respondentsCount: 0,
            isActive: q.is_active,
            badgeColor: "emerald",
            questions: (q.questions ?? [])
              .sort((a, b) => a.urutan - b.urutan)
              .map((item) => ({
                id: item.id,
                aspect: item.aspek,
                text: item.pertanyaan,
              })),
          }));
          setQuestionnaires(mappedQ);
        }
      } catch {
        // Biarkan fallback data tetap tampil bila jaringan gagal
      }
    };

    loadSupabaseAdminData();
  }, [configured]);

  const generatedPreviewAvatar = createAvatarDataUrl(
    getInitialsFromName(cName || "Konselor Baru"),
    cKategori === "Dosen" ? "#064e3b" : "#10b981",
    cKategori === "Dosen" ? "#047857" : "#0d9488",
    "#fbbf24",
    "female",
    cKategori === "Dosen"
  );

  const effectivePreviewFoto = cFotoPreviewUrl || generatedPreviewAvatar;

  const showCounselorNotification = (msg: string) => {
    setCounselorError(null);
    setCounselorToast(msg);
    setTimeout(() => setCounselorToast(null), 4000);
  };

  const resetCounselorForm = () => {
    setEditingCounselorId(null);
    setCName("");
    setCNimNidn("");
    setCNoWa("");
    setCEmail("");
    setCPassword("KonselorBKPI2026!");
    setCKategori("Dosen");
    setCJenisKelamin("Laki-laki");
    setCGelarSemester("");
    setCSpesialisasi("");
    setCSchedule("Senin & Rabu • 13.00 – 16.00 WIB");
    setCFotoPreviewUrl("");
    setSelectedFotoFile(null);
    setCFotoFileName("");
    setCIsActive(true);
    setCounselorError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleStartAddCounselor = () => {
    resetCounselorForm();
    counselorFormRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handleEditCounselor = (counselor: PeerCounselor) => {
    setEditingCounselorId(counselor.id);
    setCName(counselor.name);
    setCNoWa(counselor.no_wa ?? "");
    setCEmail(counselor.email === "-" ? "" : counselor.email);
    setCKategori(counselor.kategori);
    setCJenisKelamin(counselor.gender === "male" ? "Laki-laki" : "Perempuan");
    setCGelarSemester(counselor.gelar_atau_semester);
    setCSpesialisasi(counselor.spesialisasi);
    setCSchedule(counselor.schedule);
    setCFotoPreviewUrl(counselor.foto_url);
    setSelectedFotoFile(null);
    setCFotoFileName("Foto profil tersimpan");
    setCIsActive(counselor.is_active);
    setCounselorError(null);
    counselorFormRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setCounselorError("Ukuran foto maksimal 5 MB.");
      return;
    }

    setSelectedFotoFile(file);
    setCFotoFileName(file.name);
    setCounselorError(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCFotoPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCounselor = async (e: React.FormEvent) => {
    e.preventDefault();
    setCounselorError(null);

    if (
      !cName.trim() ||
      !cEmail.trim() ||
      !cGelarSemester.trim() ||
      !cSpesialisasi.trim()
    ) {
      return;
    }

    const cleanedWa = normalizeWaNumber(cNoWa);

    // JIKA SUPABASE AKTIF: Kirim FormData (termasuk file foto & no_wa) ke /api/admin/counselors
    if (configured) {
      setSubmittingCounselor(true);
      try {
        const formData = new FormData();
        formData.append("nama", cName.trim());
        formData.append("email", cEmail.trim());
        formData.append("nim_atau_nidn", cNimNidn.trim());
        formData.append("no_wa", cleanedWa);
        formData.append("kategori_konselor", cKategori);
        formData.append("jenis_kelamin", cJenisKelamin);
        formData.append("gelar_atau_semester", cGelarSemester.trim());
        formData.append("spesialisasi", cSpesialisasi.trim());
        formData.append("jadwal_ketersediaan", cSchedule.trim());
        formData.append("is_active", String(cIsActive));

        if (selectedFotoFile) {
          formData.append("foto", selectedFotoFile);
        }

        if (editingCounselorId) {
          formData.append("id", editingCounselorId);
          formData.append("existing_foto_url", cFotoPreviewUrl);

          const res = await fetch("/api/admin/counselors", {
            method: "PATCH",
            body: formData,
          });
          const json = await res.json();
          if (!res.ok) {
            setCounselorError(json.error ?? "Gagal memperbarui konselor.");
            return;
          }

          const mapped = mapProfileToCounselor(json.profile as ProfileRow, true);
          setCounselors((prev) =>
            prev.map((c) => (c.id === editingCounselorId ? mapped : c))
          );
          showCounselorNotification(
            `Profil & Nomor WA "${mapped.name}" berhasil diperbarui!`
          );
        } else {
          formData.append("password", cPassword.trim());
          formData.append("fallback_foto_url", generatedPreviewAvatar);

          const res = await fetch("/api/admin/counselors", {
            method: "POST",
            body: formData,
          });
          const json = await res.json();
          if (!res.ok) {
            setCounselorError(json.error ?? "Gagal membuat akun konselor.");
            return;
          }

          const mapped = mapProfileToCounselor(json.profile as ProfileRow, true);
          setCounselors((prev) => [mapped, ...prev]);
          showCounselorNotification(
            `Akun konselor "${mapped.name}" dibuat & foto tersimpan di bucket avatars!`
          );
        }

        resetCounselorForm();
      } catch {
        setCounselorError("Terjadi gangguan jaringan saat menghubungi server.");
      } finally {
        setSubmittingCounselor(false);
      }
      return;
    }

    // FALLBACK MODE SIMULASI (ketika .env.local belum diatur)
    const initials = getInitialsFromName(cName);
    const focusTopics = cSpesialisasi
      .split(/[,&/]/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingCounselorId) {
      setCounselors((prev) =>
        prev.map((c) =>
          c.id === editingCounselorId
            ? {
                ...c,
                name: cName.trim(),
                email: cEmail.trim(),
                kategori: cKategori,
                gelar_atau_semester: cGelarSemester.trim(),
                semester: cGelarSemester.trim(),
                spesialisasi: cSpesialisasi.trim(),
                focusAreas:
                  focusTopics.length > 0 ? focusTopics : [cSpesialisasi.trim()],
                schedule: cSchedule.trim() || "Senin – Jumat",
                foto_url: effectivePreviewFoto,
                is_active: cIsActive,
                available: cIsActive,
                initials,
              }
            : c
        )
      );
      showCounselorNotification(
        `Perubahan data "${cName.trim()}" berhasil disimpan (Mode Simulasi)!`
      );
    } else {
      const newCounselor: PeerCounselor = {
        id: `cs-${Date.now()}`,
        name: cName.trim(),
        email: cEmail.trim(),
        kategori: cKategori,
        foto_url: effectivePreviewFoto,
        gelar_atau_semester: cGelarSemester.trim(),
        semester: cGelarSemester.trim(),
        spesialisasi: cSpesialisasi.trim(),
        focusAreas:
          focusTopics.length > 0 ? focusTopics : [cSpesialisasi.trim()],
        bio: `Siap mendampingi mahasiswa dalam bidang ${cSpesialisasi.trim()}.`,
        schedule: cSchedule.trim() || "Senin – Jumat",
        methods: ["Online", "Offline"],
        is_active: cIsActive,
        available: cIsActive,
        sessionsCompleted: 0,
        avatarBg:
          cKategori === "Dosen"
            ? "from-emerald-800 to-emerald-950"
            : "from-emerald-500 to-teal-600",
        initials,
        gender: "female",
      };
      setCounselors((prev) => [newCounselor, ...prev]);
      showCounselorNotification(
        `Konselor baru "${cName.trim()}" berhasil ditambahkan (Mode Simulasi)!`
      );
    }

    resetCounselorForm();
  };

  const handleDeleteCounselor = async (id: string, name: string) => {
    if (configured) {
      const res = await fetch(
        `/api/admin/counselors?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setCounselorError(json.error ?? "Gagal menghapus konselor.");
        return;
      }
    }

    setCounselors((prev) => prev.filter((c) => c.id !== id));
    if (editingCounselorId === id) {
      resetCounselorForm();
    }
    showCounselorNotification(
      `Akun & foto konselor "${name}" berhasil dihapus.`
    );
  };

  const handleToggleCounselorActive = async (id: string) => {
    const target = counselors.find((c) => c.id === id);
    if (!target) return;
    const nextActive = !target.is_active;

    if (configured) {
      try {
        const res = await fetch("/api/admin/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "toggle_counselor_active",
            id,
            is_active: nextActive,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setCounselorError(json.error ?? "Gagal mengubah status konselor.");
          return;
        }
      } catch {
        setCounselorError("Terjadi gangguan jaringan saat mengubah status konselor.");
        return;
      }
    }

    setCounselors((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, is_active: nextActive, available: nextActive } : c
      )
    );
  };

  const filteredCounselors =
    counselorFilter === "Semua"
      ? counselors
      : counselors.filter((c) => c.kategori === counselorFilter);

  // Handlers: Konseling & Verifikasi Pembayaran
  const updateRequestStatus = async (id: string, status: CounselingStatus) => {
    setRequestError(null);
    if (configured) {
      try {
        const res = await fetch("/api/admin/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_session_status",
            id,
            status,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setRequestError(json.error ?? "Gagal mengubah status sesi konseling.");
          return;
        }
      } catch {
        setRequestError("Terjadi gangguan jaringan saat mengubah status sesi.");
        return;
      }
    }
    setRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status } : req))
    );
  };

  const handleUpdatePaymentStatus = async (
    id: string,
    nextPaymentStatus: PaymentStatus
  ) => {
    setRequestError(null);
    if (configured) {
      try {
        const res = await fetch("/api/admin/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "update_payment_status",
            id,
            status_pembayaran: nextPaymentStatus,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setRequestError(json.error ?? "Gagal mengubah status pembayaran.");
          return;
        }
      } catch {
        setRequestError("Terjadi gangguan jaringan saat mengubah status pembayaran.");
        return;
      }
    }
    setRequests((prev) =>
      prev.map((req) =>
        req.id === id ? { ...req, statusPembayaran: nextPaymentStatus } : req
      )
    );
    setProofModalReq((prev) =>
      prev && prev.id === id
        ? { ...prev, statusPembayaran: nextPaymentStatus }
        : prev
    );
  };

  const handleDeleteRequest = async (req: CounselingRequest) => {
    if (
      !window.confirm(
        `Hapus permanen pengajuan konseling milik ${req.studentName}? Data & bukti bayar (jika ada) akan dihapus dari database & storage.`
      )
    ) {
      return;
    }

    setRequestError(null);
    if (configured) {
      try {
        const res = await fetch(
          `/api/sessions?id=${encodeURIComponent(req.id)}`,
          { method: "DELETE" }
        );
        const json = await res.json();
        if (!res.ok) {
          setRequestError(json.error ?? "Gagal menghapus pengajuan konseling.");
          return;
        }
      } catch {
        setRequestError("Terjadi gangguan jaringan saat menghapus pengajuan.");
        return;
      }
    }

    setRequests((prev) => prev.filter((item) => item.id !== req.id));
  };

  const filteredRequests =
    statusFilter === "Semua"
      ? requests
      : requests.filter((r) => r.status === statusFilter);

  // Handlers: Profil
  const handleAddMission = () => {
    if (!newMission.trim()) return;
    setProfile((prev) => ({
      ...prev,
      missions: [...prev.missions, newMission.trim()],
    }));
    setNewMission("");
  };

  const handleRemoveMission = (index: number) => {
    setProfile((prev) => ({
      ...prev,
      missions: prev.missions.filter((_, idx) => idx !== index),
    }));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (configured) {
      try {
        const res = await fetch("/api/admin/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_org_profile",
            nama_organisasi: profile.name,
            periode_kabinet: profile.period,
            tagline: profile.tagline,
            deskripsi: profile.description,
            visi: profile.vision,
            misi: profile.missions,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setProfileError(json.error ?? "Gagal menyimpan profil organisasi.");
          return;
        }
      } catch {
        setProfileError("Terjadi gangguan jaringan saat menyimpan profil.");
        return;
      }
    }
    setProfileSavedToast(true);
    setTimeout(() => setProfileSavedToast(false), 3000);
  };

  // Handlers: Form Builder
  const handleAddQuestion = () => {
    if (!draftQuestionText.trim()) return;
    const newQ: QuestionnaireQuestion = {
      id: `q-${Date.now()}`,
      text: draftQuestionText.trim(),
      aspect: draftQuestionAspect.trim() || "Refleksi Umum",
    };
    setBuilderQuestions((prev) => [...prev, newQ]);
    setDraftQuestionText("");
    setDraftQuestionAspect("");
  };

  const handleRemoveQuestion = (id: string) => {
    setBuilderQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handlePublishQuestionnaire = async (e: React.FormEvent) => {
    e.preventDefault();
    setBuilderError(null);
    if (!builderTitle.trim() || builderQuestions.length === 0) return;

    let createdId = `angket-${Date.now()}`;

    if (configured) {
      try {
        const res = await fetch("/api/admin/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "publish_questionnaire",
            judul: builderTitle.trim(),
            kategori: builderCategory,
            deskripsi: builderDesc.trim(),
            estimasi_menit: builderMinutes,
            questions: builderQuestions.map((q) => ({
              aspect: q.aspect,
              text: q.text,
            })),
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setBuilderError(json.error ?? "Gagal mempublikasikan angket.");
          return;
        }
        if (json.id) {
          createdId = String(json.id);
        }
      } catch {
        setBuilderError("Terjadi gangguan jaringan saat mempublikasikan angket.");
        return;
      }
    }

    const created: Questionnaire = {
      id: createdId,
      title: builderTitle.trim(),
      shortTitle: builderTitle.trim().slice(0, 28),
      category: builderCategory,
      description: builderDesc.trim(),
      estimatedMinutes: builderMinutes,
      respondentsCount: 0,
      isActive: true,
      badgeColor: "emerald",
      questions: builderQuestions,
    };
    setQuestionnaires((prev) => [created, ...prev]);
    setBuilderSavedToast(true);
    setTimeout(() => setBuilderSavedToast(false), 3500);
  };

  const waitingCount = requests.filter((r) => r.status === "Menunggu").length;
  const activeCounselorsCount = counselors.filter((c) => c.is_active).length;
  const dosenCount = counselors.filter((c) => c.kategori === "Dosen").length;
  const sebayaCount = counselors.filter(
    (c) => c.kategori === "Konselor Sebaya"
  ).length;
  const totalRespondents = questionnaires.reduce(
    (sum, q) => sum + q.respondentsCount,
    0
  );

  return (
    <div className="bg-slate-50/70 min-h-screen pb-24">
      {/* Admin Top Header */}
      <section className="bg-white border-b border-emerald-100 pt-10 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider mb-2">
                <LayoutDashboard className="w-3.5 h-3.5 text-amber-600" />
                Dashboard Admin HMPS BKPI
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 tracking-tight">
                Panel Kontrol Pengurus &amp; Manajemen Konselor
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Buat akun Dosen &amp; Konselor Sebaya (terhubung ke Supabase
                Auth, tabel <code>profiles</code>, dan bucket{" "}
                <code>avatars</code>).
              </p>
            </div>
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl border text-xs font-semibold w-fit ${
                configured
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full animate-pulse ${
                  configured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {configured
                ? "Terhubung ke Supabase (@supabase/ssr)"
                : "Mode Pratinjau (.env.local belum diatur)"}
            </div>
          </div>

          {/* KPI Overview Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-7">
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Total Konselor
                </span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-950 mt-2">
                {counselors.length}
              </div>
              <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                {dosenCount} Dosen • {sebayaCount} Sebaya ({activeCounselorsCount}{" "}
                Aktif)
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Pengajuan Masuk
                </span>
                <HeartHandshake className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-950 mt-2">
                {requests.length}
              </div>
              <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
                {waitingCount} menunggu konfirmasi
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Angket Aktif
                </span>
                <ClipboardList className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-950 mt-2">
                {questionnaires.length}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Instrumen Skala Likert 1–4
              </p>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Total Responden
                </span>
                <CalendarClock className="w-4 h-4 text-teal-600" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-950 mt-2">
                {totalRespondents}
              </div>
              <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                Mahasiswa berpartisipasi
              </p>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 mt-7 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setActiveTab("konselor")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "konselor"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <UserCheck className="w-4 h-4" />
              Manajemen Konselor
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  activeTab === "konselor"
                    ? "bg-amber-400 text-emerald-950"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {counselors.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("konseling")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "konseling"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <HeartHandshake className="w-4 h-4" />
              Pengajuan Konseling
              {waitingCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    activeTab === "konseling"
                      ? "bg-amber-400 text-emerald-950"
                      : "bg-amber-200 text-amber-950"
                  }`}
                >
                  {waitingCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("tarif")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "tarif"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <Wallet className="w-4 h-4" />
              Tarif Konseling
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("pengurus")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "pengurus"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <Users className="w-4 h-4" />
              Struktur Pengurus
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("galeri")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "galeri"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <Camera className="w-4 h-4" />
              Galeri
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("brosur")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "brosur"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <Megaphone className="w-4 h-4" />
              Brosur PMB
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("faq")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "faq"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              FAQ &amp; Kontak
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("profil")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "profil"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <Building2 className="w-4 h-4" />
              Kelola Konten Profil
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("builder")}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all inline-flex items-center gap-2 cursor-pointer ${
                activeTab === "builder"
                  ? "bg-emerald-600 text-white shadow-sm"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-800"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Form Builder Angket
            </button>
          </div>
        </div>
      </section>

      {/* TAB CONTENT */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* TAB 1: MANAJEMEN KONSELOR (BUAT AKUN + UPLOAD BUCKET AVATARS) */}
        {activeTab === "konselor" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-emerald-100 shadow-xs">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950">
                  Pembuatan Akun &amp; Manajemen Konselor
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Tambahkan akun konselor baru (Dosen/Mahasiswa) beserta unggah
                  foto profil ke bucket publik <code>avatars</code> dan tabel{" "}
                  <code>profiles</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartAddCounselor}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm shadow-emerald-600/20 transition-all shrink-0 cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-amber-300" />
                Tambah Konselor Baru
              </button>
            </div>

            {counselorToast && (
              <div className="p-4 rounded-2xl bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 shadow-md">
                <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
                <span>{counselorToast}</span>
              </div>
            )}

            {counselorError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <span>{counselorError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT COLUMN: FORM PEMBUATAN / EDIT AKUN KONSELOR */}
              <div
                ref={counselorFormRef}
                className="lg:col-span-5 bg-white rounded-3xl border border-emerald-200/80 shadow-md overflow-hidden"
              >
                <div
                  className={`p-5 sm:p-6 text-white ${
                    editingCounselorId
                      ? "bg-gradient-to-r from-amber-600 to-emerald-700"
                      : "bg-gradient-to-r from-emerald-700 to-teal-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                      {editingCounselorId ? (
                        <>
                          <Edit3 className="w-3.5 h-3.5" />
                          Mode Edit Profil Konselor
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          Buat Akun Konselor Baru
                        </>
                      )}
                    </span>
                    {editingCounselorId && (
                      <button
                        type="button"
                        onClick={resetCounselorForm}
                        className="text-xs font-bold bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Batal Edit
                      </button>
                    )}
                  </div>
                  <h3 className="text-lg font-extrabold mt-1">
                    {editingCounselorId
                      ? `Perbarui: ${cName}`
                      : "Registrasi Akun & Upload Avatar"}
                  </h3>
                </div>

                <form
                  onSubmit={handleSaveCounselor}
                  className="p-5 sm:p-6 space-y-4"
                >
                  {/* Preview & Upload Foto ke Bucket avatars */}
                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80">
                    <label className="block text-xs font-bold text-emerald-950 mb-2.5">
                      Foto Profil (Bucket Supabase: <code>avatars</code>)
                    </label>
                    <div className="flex items-center gap-4">
                      <div className="relative shrink-0">
                        <img
                          src={effectivePreviewFoto}
                          alt="Preview Foto Profil"
                          className={`w-18 h-18 rounded-2xl object-cover shadow-sm ring-2 ${
                            cKategori === "Dosen"
                              ? "ring-emerald-800"
                              : "ring-amber-400"
                          }`}
                        />
                        <span
                          className={`absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold shadow-xs ${
                            cKategori === "Dosen"
                              ? "bg-emerald-800 text-white"
                              : "bg-amber-400 text-emerald-950"
                          }`}
                        >
                          {cKategori === "Dosen" ? "DOSEN" : "SEBAYA"}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/svg+xml"
                          onChange={handlePhotoUpload}
                          className="hidden"
                          id="counselor-photo-upload"
                        />
                        <div className="flex flex-wrap gap-2">
                          <label
                            htmlFor="counselor-photo-upload"
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                          >
                            <Upload className="w-3.5 h-3.5 text-emerald-600" />
                            Pilih File Foto
                          </label>
                          {cFotoPreviewUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setCFotoPreviewUrl("");
                                setSelectedFotoFile(null);
                                setCFotoFileName("");
                                if (fileInputRef.current)
                                  fileInputRef.current.value = "";
                              }}
                              className="px-2.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold"
                            >
                              Reset Avatar
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {cFotoFileName
                            ? `File dipilih: ${cFotoFileName}`
                            : "Maks. 5 MB (JPG/PNG/WebP) -> publik di bucket avatars."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Kategori Konselor */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Kategori Konselor *
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCKategori("Dosen");
                          if (!cGelarSemester)
                            setCGelarSemester("M.Pd., Kons.");
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                          cKategori === "Dosen"
                            ? "border-emerald-800 bg-emerald-900 text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
                        }`}
                      >
                        <GraduationCap
                          className={`w-5 h-5 shrink-0 ${
                            cKategori === "Dosen"
                              ? "text-amber-300"
                              : "text-emerald-700"
                          }`}
                        />
                        <div>
                          <div className="text-xs font-extrabold">Dosen</div>
                          <div
                            className={`text-[10px] ${
                              cKategori === "Dosen"
                                ? "text-emerald-200"
                                : "text-slate-400"
                            }`}
                          >
                            Badge Hijau Tua
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCKategori("Konselor Sebaya");
                          if (
                            !cGelarSemester ||
                            cGelarSemester === "M.Pd., Kons."
                          )
                            setCGelarSemester("Semester 5");
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                          cKategori === "Konselor Sebaya"
                            ? "border-amber-500 bg-amber-400 text-emerald-950 shadow-sm"
                            : "border-slate-200 bg-white text-slate-700 hover:border-amber-300"
                        }`}
                      >
                        <HeartHandshake
                          className={`w-5 h-5 shrink-0 ${
                            cKategori === "Konselor Sebaya"
                              ? "text-emerald-950"
                              : "text-amber-500"
                          }`}
                        />
                        <div>
                          <div className="text-xs font-extrabold">
                            Konselor Sebaya
                          </div>
                          <div
                            className={`text-[10px] ${
                              cKategori === "Konselor Sebaya"
                                ? "text-emerald-900"
                                : "text-slate-400"
                            }`}
                          >
                            Badge Kuning
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Jenis Kelamin (untuk Sapaan WA Bapak/Ibu atau Mas/Mba) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Jenis Kelamin Konselor *
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setCJenisKelamin("Laki-laki")}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          cJenisKelamin === "Laki-laki"
                            ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/30"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                        }`}
                      >
                        Laki-laki ({cKategori === "Dosen" ? "Bapak" : "Mas"})
                      </button>
                      <button
                        type="button"
                        onClick={() => setCJenisKelamin("Perempuan")}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          cJenisKelamin === "Perempuan"
                            ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/30"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                        }`}
                      >
                        Perempuan ({cKategori === "Dosen" ? "Ibu" : "Mba"})
                      </button>
                    </div>
                  </div>

                  {/* Nama & NIDN/NIM */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nama Lengkap *
                      </label>
                      <input
                        type="text"
                        required
                        value={cName}
                        onChange={(e) => setCName(e.target.value)}
                        placeholder={
                          cKategori === "Dosen"
                            ? "Dr. H. Ahmad Fauzi, M.Pd., Kons."
                            : "Nabila Zahra K."
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {cKategori === "Dosen" ? "NIDN / NIP" : "NIM"}
                      </label>
                      <input
                        type="text"
                        value={cNimNidn}
                        onChange={(e) => setCNimNidn(e.target.value)}
                        placeholder={
                          cKategori === "Dosen" ? "0614088801" : "241103019"
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Email & Gelar/Semester */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Email Login Konselor *
                      </label>
                      <input
                        type="email"
                        required
                        value={cEmail}
                        onChange={(e) => setCEmail(e.target.value)}
                        placeholder="konselor@ibntegal.ac.id"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Gelar atau Semester *
                      </label>
                      <input
                        type="text"
                        required
                        value={cGelarSemester}
                        onChange={(e) => setCGelarSemester(e.target.value)}
                        placeholder={
                          cKategori === "Dosen"
                            ? "M.Pd., Kons."
                            : "Semester 5"
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Nomor WhatsApp Konselor (Awalan 62) */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        Nomor WhatsApp Konselor (Awalan 62) *
                      </span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={cNoWa}
                      onChange={(e) => setCNoWa(e.target.value)}
                      onBlur={() => setCNoWa(normalizeWaNumber(cNoWa))}
                      placeholder="Contoh: 6281234567890"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                    />
                    <p className="text-[11px] text-emerald-700 font-medium mt-1 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      Privasi terjaga: tidak tampil di halaman publik{" "}
                      <code>/konseling</code> (hanya terbuka bagi klien yang
                      sesinya Disetujui).
                    </p>
                  </div>

                  {/* Password Awal (Khusus saat membuat akun baru) */}
                  {!editingCounselorId && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                          <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                          Password Awal Akun Konselor *
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setCPassword(
                              `BKPI-${Math.floor(1000 + Math.random() * 9000)}!`
                            )
                          }
                          className="text-[11px] font-bold text-emerald-700 hover:underline"
                        >
                          Acak Password
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        minLength={6}
                        value={cPassword}
                        onChange={(e) => setCPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-500"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">
                        Konselor dapat langsung login di <code>/login</code>{" "}
                        menggunakan email &amp; password ini untuk mengakses{" "}
                        <code>/konselor</code>.
                      </p>
                    </div>
                  )}

                  {/* Spesialisasi */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Spesialisasi / Fokus Keahlian *
                    </label>
                    <input
                      type="text"
                      required
                      value={cSpesialisasi}
                      onChange={(e) => setCSpesialisasi(e.target.value)}
                      placeholder="Contoh: Konseling Karir & Akademik"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Jadwal Ketersediaan */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Jadwal Ketersediaan
                    </label>
                    <input
                      type="text"
                      value={cSchedule}
                      onChange={(e) => setCSchedule(e.target.value)}
                      placeholder="Contoh: Senin & Rabu • 13.00 – 16.00 WIB"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Toggle Switch Status Ketersediaan */}
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div>
                      <div className="text-xs font-bold text-emerald-950">
                        Status Ketersediaan Jadwal (<code>is_active</code>)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {cIsActive
                          ? "Aktif — Terbuka untuk publik & klien"
                          : "Nonaktif — Disembunyikan dari pilihan klien"}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={cIsActive}
                      onClick={() => setCIsActive(!cIsActive)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        cIsActive ? "bg-emerald-600" : "bg-slate-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                          cIsActive ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="submit"
                      disabled={submittingCounselor}
                      className="flex-1 py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submittingCounselor ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Menyimpan ke Supabase...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 text-amber-300" />
                          {editingCounselorId
                            ? "Simpan Perubahan"
                            : "Buat Akun & Simpan Konselor"}
                        </>
                      )}
                    </button>
                    {editingCounselorId && (
                      <button
                        type="button"
                        onClick={resetCounselorForm}
                        className="px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {/* RIGHT COLUMN: DAFTAR KONSELOR TERDAFTAR */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80">
                  <span className="text-sm font-extrabold text-emerald-950">
                    Daftar Konselor Terdaftar ({filteredCounselors.length})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(["Semua", "Dosen", "Konselor Sebaya"] as const).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCounselorFilter(cat)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            counselorFilter === cat
                              ? cat === "Dosen"
                                ? "bg-emerald-800 text-white"
                                : cat === "Konselor Sebaya"
                                ? "bg-amber-400 text-emerald-950"
                                : "bg-emerald-600 text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-emerald-50"
                          }`}
                        >
                          {cat === "Dosen" ? "Dosen BKPI" : cat}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="space-y-3.5">
                  {filteredCounselors.map((counselor) => {
                    const isDosen = counselor.kategori === "Dosen";
                    const isBeingEdited = editingCounselorId === counselor.id;

                    return (
                      <div
                        key={counselor.id}
                        className={`bg-white rounded-3xl p-5 border transition-all ${
                          isBeingEdited
                            ? "border-amber-400 ring-2 ring-amber-400/30 shadow-md"
                            : "border-slate-200/80 hover:border-emerald-200 shadow-xs"
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-4 min-w-0">
                            <img
                              src={counselor.foto_url}
                              alt={counselor.name}
                              className={`w-15 h-15 rounded-2xl object-cover shrink-0 shadow-xs ring-2 ${
                                isDosen
                                  ? "ring-emerald-800/30"
                                  : "ring-amber-400/60"
                              }`}
                            />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                                    isDosen
                                      ? "bg-emerald-800 text-white"
                                      : "bg-amber-400 text-emerald-950"
                                  }`}
                                >
                                  {isDosen ? (
                                    <GraduationCap className="w-3 h-3 text-amber-300" />
                                  ) : (
                                    <HeartHandshake className="w-3 h-3 text-emerald-950" />
                                  )}
                                  {counselor.kategori}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200/60 text-xs font-bold">
                                  {counselor.gelar_atau_semester}
                                </span>
                              </div>

                              <h3 className="font-extrabold text-base text-emerald-950 truncate">
                                {counselor.name}
                              </h3>

                              <p className="text-xs font-semibold text-emerald-700">
                                Spesialisasi: {counselor.spesialisasi}
                              </p>

                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                                  {counselor.email || "-"}
                                </span>
                                {counselor.no_wa && (
                                  <>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                                      <Phone className="w-3 h-3" />
                                      {counselor.no_wa} (Privat)
                                    </span>
                                  </>
                                )}
                                <span>•</span>
                                <span>{counselor.schedule}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`text-xs font-bold ${
                                  counselor.is_active
                                    ? "text-emerald-700"
                                    : "text-slate-400"
                                }`}
                              >
                                {counselor.is_active ? "Aktif" : "Nonaktif"}
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={counselor.is_active}
                                onClick={() =>
                                  handleToggleCounselorActive(counselor.id)
                                }
                                title="Ubah ketersediaan jadwal"
                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                                  counselor.is_active
                                    ? "bg-emerald-600"
                                    : "bg-slate-300"
                                }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                                    counselor.is_active
                                      ? "translate-x-5"
                                      : "translate-x-0"
                                  }`}
                                />
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleEditCounselor(counselor)}
                                className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteCounselor(
                                    counselor.id,
                                    counselor.name
                                  )
                                }
                                className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Hapus
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB PENGATURAN TARIF KONSELING BERBAYAR / GRATIS */}
        {activeTab === "tarif" && <AdminPricingTab />}

        {/* TAB MANAJEMEN STRUKTUR PENGURUS */}
        {activeTab === "pengurus" && <AdminPengurusTab />}

        {/* TAB GALERI DOKUMENTASI */}
        {activeTab === "galeri" && <AdminGalleryTab />}

        {/* TAB BROSUR PENDAFTARAN KAMPUS */}
        {activeTab === "brosur" && <AdminBrochureTab />}

        {/* TAB FAQ & LINK KONTAK (MAPS, IG, WA) */}
        {activeTab === "faq" && <AdminFaqContactTab />}

        {/* TAB 2: DAFTAR PENGAJUAN KONSELING MASUK */}
        {activeTab === "konseling" && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-emerald-950">
                  Daftar Pengajuan Konseling Masuk
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Konfirmasi jadwal, ubah status sesi, dan tinjau ringkasan
                  keluhan mahasiswa.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    "Semua",
                    "Menunggu",
                    "Disetujui",
                    "Dijadwalkan Ulang",
                    "Selesai",
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      statusFilter === st
                        ? "bg-emerald-700 text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-emerald-300"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {requestError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {requestError}
              </div>
            )}

            <div className="space-y-4">
              {filteredRequests.map((req) => {
                const statusBadge =
                  req.status === "Menunggu"
                    ? "bg-amber-100 text-amber-900 border-amber-200"
                    : req.status === "Disetujui"
                    ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                    : req.status === "Selesai"
                    ? "bg-teal-100 text-teal-800 border-teal-200"
                    : "bg-sky-100 text-sky-900 border-sky-200";

                return (
                  <div
                    key={req.id}
                    className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs hover:border-emerald-200 transition-colors"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-2.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                            {req.id.slice(0, 12)}
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusBadge}`}
                          >
                            {req.status}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                            {req.method === "Online" ? (
                              <Laptop className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5 text-amber-600" />
                            )}
                            {req.method}
                          </span>
                          {/* Badge Status Pembayaran jika Sesi Berbayar */}
                          {(req.nominalBayar ?? 0) > 0 ||
                          (req.statusPembayaran &&
                            req.statusPembayaran !== "Gratis") ? (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full border ${
                                req.statusPembayaran === "Lunas"
                                  ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                                  : req.statusPembayaran === "Ditolak"
                                  ? "bg-rose-100 text-rose-800 border-rose-200"
                                  : "bg-amber-100 text-amber-950 border-amber-300"
                              }`}
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              {formatRupiah(req.nominalBayar ?? 0)} •{" "}
                              {req.statusPembayaran ?? "Menunggu Verifikasi"}
                            </span>
                          ) : (
                            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Gratis
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            Dikirim: {req.createdAt}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-bold text-base text-emerald-950">
                            {req.studentName}{" "}
                            <span className="text-xs font-medium text-slate-500">
                              • NIM {req.nim} ({req.semester}) • WA:{" "}
                              {req.noWaKlien}
                            </span>
                          </h3>
                          <p className="text-xs sm:text-sm text-emerald-800 font-semibold mt-0.5">
                            Konselor: {req.counselorName} • Jadwal: {req.date} (
                            {req.timeSlot}) • Topik: {req.topic}
                          </p>
                          {req.lokasiAtauLink && (
                            <p className="text-xs text-slate-600 mt-1">
                              <strong>Lokasi/Link:</strong> {req.lokasiAtauLink}
                            </p>
                          )}
                        </div>

                        <p className="text-sm text-slate-600 bg-slate-50 rounded-2xl p-3.5 border border-slate-100 leading-relaxed">
                          &ldquo;{req.concern}&rdquo;
                        </p>
                      </div>

                      <div className="flex flex-wrap lg:flex-col gap-2 shrink-0 lg:w-48">
                        {((req.nominalBayar ?? 0) > 0 || req.buktiBayarUrl) && (
                          <button
                            type="button"
                            onClick={() => setProofModalReq(req)}
                            className="flex-1 lg:flex-none px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Lihat Bukti Bayar
                          </button>
                        )}
                        {req.status !== "Disetujui" &&
                          req.status !== "Selesai" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateRequestStatus(req.id, "Disetujui")
                              }
                              className="flex-1 lg:flex-none px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Setujui Sesi
                            </button>
                          )}
                        {req.status === "Disetujui" && (
                          <button
                            type="button"
                            onClick={() =>
                              updateRequestStatus(req.id, "Selesai")
                            }
                            className="flex-1 lg:flex-none px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Tandai Selesai
                          </button>
                        )}
                        {req.status !== "Dijadwalkan Ulang" &&
                          req.status !== "Selesai" && (
                            <button
                              type="button"
                              onClick={() =>
                                updateRequestStatus(req.id, "Dijadwalkan Ulang")
                              }
                              className="flex-1 lg:flex-none px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Jadwalkan Ulang
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => handleDeleteRequest(req)}
                          className="flex-1 lg:flex-none px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus Sesi
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredRequests.length === 0 && (
                <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-sm text-slate-500">
                  Belum ada pengajuan dengan status{" "}
                  <strong>{statusFilter}</strong>.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: KELOLA KONTEN PROFIL */}
        {activeTab === "profil" && (
          <form
            onSubmit={handleSaveProfile}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-emerald-950">
                    Editor Profil &amp; Visi-Misi HMPS BKPI
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tersimpan pada tabel <code>organization_content</code> di
                    Supabase.
                  </p>
                </div>
                {profileSavedToast && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    Tersimpan!
                  </span>
                )}
              </div>

              {profileError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {profileError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nama Singkat Organisasi
                  </label>
                  <input
                    type="text"
                    value={profile.name}
                    onChange={(e) =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Periode Kabinet
                  </label>
                  <input
                    type="text"
                    value={profile.period}
                    onChange={(e) =>
                      setProfile({ ...profile, period: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tagline Utama
                </label>
                <input
                  type="text"
                  value={profile.tagline}
                  onChange={(e) =>
                    setProfile({ ...profile, tagline: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Deskripsi Profil Organisasi
                </label>
                <textarea
                  rows={3}
                  value={profile.description}
                  onChange={(e) =>
                    setProfile({ ...profile, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Visi Organisasi
                </label>
                <textarea
                  rows={2}
                  value={profile.vision}
                  onChange={(e) =>
                    setProfile({ ...profile, vision: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Daftar Misi ({profile.missions.length})
                </label>
                <div className="space-y-2">
                  {profile.missions.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                    >
                      <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-sm text-slate-700 flex-1">{m}</p>
                      <button
                        type="button"
                        onClick={() => handleRemoveMission(idx)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Hapus misi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMission}
                    onChange={(e) => setNewMission(e.target.value)}
                    placeholder="Tambahkan poin misi baru..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddMission}
                    className="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm"
                >
                  <Save className="w-4 h-4 text-amber-300" />
                  Simpan Perubahan Profil
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 bg-gradient-to-br from-emerald-800 to-teal-800 rounded-3xl p-6 text-white space-y-4 shadow-lg">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-amber-300 text-xs font-bold">
                <Eye className="w-3.5 h-3.5" />
                Live Preview Kartu Profil
              </div>
              <div>
                <p className="text-xs text-emerald-200 font-semibold">
                  {profile.period}
                </p>
                <h3 className="text-xl font-extrabold mt-0.5">
                  {profile.name}
                </h3>
                <p className="text-xs text-amber-300 italic mt-1">
                  &ldquo;{profile.tagline}&rdquo;
                </p>
              </div>
              <p className="text-xs text-emerald-100/90 leading-relaxed">
                {profile.description}
              </p>
              <div className="pt-3 border-t border-white/15">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                  Visi
                </p>
                <p className="text-xs text-white/95 leading-relaxed">
                  {profile.vision}
                </p>
              </div>
            </div>
          </form>
        )}

        {/* TAB 4: FORM BUILDER ANGKET */}
        {activeTab === "builder" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handlePublishQuestionnaire}
              className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-emerald-950">
                    Form Builder Angket Skala Likert (1–4)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tersimpan pada tabel <code>questionnaires</code> dan{" "}
                    <code>questions</code>.
                  </p>
                </div>
                {builderSavedToast && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    Angket Dipublikasikan!
                  </span>
                )}
              </div>

              {builderError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {builderError}
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Judul Angket *
                  </label>
                  <input
                    type="text"
                    required
                    value={builderTitle}
                    onChange={(e) => setBuilderTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Kategori
                    </label>
                    <select
                      value={builderCategory}
                      onChange={(e) => setBuilderCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Kesehatan Mental">Kesehatan Mental</option>
                      <option value="Refleksi Diri">Refleksi Diri</option>
                      <option value="Relasi & Sosial">Relasi &amp; Sosial</option>
                      <option value="Evaluasi Program">Evaluasi Program</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Estimasi Waktu (Menit)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={builderMinutes}
                      onChange={(e) =>
                        setBuilderMinutes(Number(e.target.value) || 3)
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={builderDesc}
                    onChange={(e) => setBuilderDesc(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Tambah Pernyataan / Soal Baru
                </div>
                <input
                  type="text"
                  value={draftQuestionAspect}
                  onChange={(e) => setDraftQuestionAspect(e.target.value)}
                  placeholder="Aspek penilaian (misal: Manajemen Waktu)"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-emerald-200 text-xs focus:outline-none focus:border-emerald-500"
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={draftQuestionText}
                    onChange={(e) => setDraftQuestionText(e.target.value)}
                    placeholder="Tulis pernyataan skala Likert di sini..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-emerald-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Soal
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-700">
                  Daftar Pertanyaan Draft ({builderQuestions.length})
                </p>
                {builderQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-3"
                  >
                    <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                        {q.aspect}
                      </span>
                      <p className="text-sm text-slate-800 font-medium mt-1">
                        {q.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveQuestion(q.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={builderQuestions.length === 0}
                className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-sm shadow-sm inline-flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4 text-amber-300" />
                Publikasikan Angket ke Daftar Aktif
              </button>
            </form>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-emerald-200 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                    <Eye className="w-3.5 h-3.5" />
                    Preview Tampilan Mahasiswa
                  </span>
                  <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                    {builderCategory}
                  </span>
                </div>

                <div>
                  <h3 className="font-extrabold text-base text-emerald-950">
                    {builderTitle || "Judul Angket Baru"}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{builderDesc}</p>
                </div>

                {builderQuestions[0] && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <p className="text-xs font-semibold text-emerald-950">
                      1. {builderQuestions[0].text}
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {LIKERT_OPTIONS.map((opt) => (
                        <div
                          key={opt.value}
                          className="text-center py-2 px-1 rounded-xl bg-white border border-slate-200 text-[10px] font-bold text-slate-600"
                        >
                          <div className="text-emerald-700 text-xs">
                            {opt.value}
                          </div>
                          <div>{opt.shortLabel}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
                <h3 className="font-extrabold text-sm text-emerald-950">
                  Daftar Angket Terpublikasi ({questionnaires.length})
                </h3>
                <div className="space-y-2.5">
                  {questionnaires.map((q) => (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-100 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs sm:text-sm text-emerald-950 truncate">
                          {q.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {q.category} • {q.questions.length} Soal •{" "}
                          {q.respondentsCount} Responden
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                        Aktif
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Modal Preview Bukti Pembayaran */}
      <PaymentProofModal
        open={Boolean(proofModalReq)}
        onClose={() => setProofModalReq(null)}
        kodeTiket={proofModalReq?.id.slice(0, 12) ?? ""}
        studentName={proofModalReq?.studentName ?? ""}
        nominalBayar={proofModalReq?.nominalBayar ?? 0}
        statusPembayaran={
          proofModalReq?.statusPembayaran ?? "Menunggu Verifikasi"
        }
        buktiBayarUrl={proofModalReq?.buktiBayarUrl ?? null}
        onVerifyStatus={(st) => {
          if (proofModalReq) {
            handleUpdatePaymentStatus(proofModalReq.id, st);
          }
        }}
      />
    </div>
  );
}
