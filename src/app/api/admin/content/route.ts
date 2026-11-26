import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

/**
 * GET /api/admin/content
 * Memuat daftar konselor, sesi konseling, konten organisasi, dan angket untuk Dashboard Admin.
 */
export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const [counselorsRes, sessionsRes, orgRes, questionnairesRes] =
    await Promise.all([
      auth.db
        .from("profiles")
        .select("*")
        .eq("role", "konselor")
        .order("created_at", { ascending: false }),
      auth.db
        .from("counseling_sessions")
        .select(
          "*, klien:profiles!counseling_sessions_klien_id_fkey(id, nama, nim_atau_nidn, gelar_atau_semester, email, no_wa), konselor:profiles!counseling_sessions_konselor_id_fkey(id, nama, kategori_konselor, gelar_atau_semester)"
        )
        .order("created_at", { ascending: false }),
      auth.db
        .from("organization_content")
        .select("*")
        .eq("id", "main")
        .maybeSingle(),
      auth.db
        .from("questionnaires")
        .select("*, questions(id, aspek, pertanyaan, urutan)")
        .order("created_at", { ascending: false }),
    ]);

  return NextResponse.json(
    {
      counselors: counselorsRes.data ?? [],
      sessions: sessionsRes.data ?? [],
      orgContent: orgRes.data ?? null,
      questionnaires: questionnairesRes.data ?? [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * POST /api/admin/content
 * Menangani aksi admin: toggle konselor aktif, ubah status sesi/pembayaran,
 * simpan konten profil organisasi, dan publikasikan angket baru.
 */
export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const action = String(body?.action ?? "");

  if (action === "toggle_counselor_active") {
    const id = String(body?.id ?? "").trim();
    const isActive = Boolean(body?.is_active);
    if (!id) {
      return NextResponse.json({ error: "ID konselor wajib diisi." }, { status: 400 });
    }
    const { error } = await auth.db
      .from("profiles")
      .update({ is_active: isActive })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  }

  if (action === "update_session_status") {
    const id = String(body?.id ?? "").trim();
    const status = String(body?.status ?? "").trim();
    if (!id || !status) {
      return NextResponse.json({ error: "ID sesi & status wajib diisi." }, { status: 400 });
    }
    const { error } = await auth.db
      .from("counseling_sessions")
      .update({ status })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  }

  if (action === "update_payment_status") {
    const id = String(body?.id ?? "").trim();
    const statusPembayaran = String(body?.status_pembayaran ?? "").trim();
    if (!id || !statusPembayaran) {
      return NextResponse.json(
        { error: "ID sesi & status pembayaran wajib diisi." },
        { status: 400 }
      );
    }
    const { error } = await auth.db
      .from("counseling_sessions")
      .update({ status_pembayaran: statusPembayaran })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  }

  if (action === "save_org_profile") {
    const { error } = await auth.db.from("organization_content").upsert(
      {
        id: "main",
        nama_organisasi: String(body?.nama_organisasi ?? "HMPS BKPI").trim(),
        periode_kabinet: String(body?.periode_kabinet ?? "").trim(),
        tagline: String(body?.tagline ?? "").trim(),
        deskripsi: String(body?.deskripsi ?? "").trim(),
        visi: String(body?.visi ?? "").trim(),
        misi: Array.isArray(body?.misi) ? body.misi : [],
        updated_by: auth.user.id,
      },
      { onConflict: "id" }
    );

    if (error) {
      return NextResponse.json(
        { error: `Gagal menyimpan profil organisasi: ${error.message}` },
        { status: 400 }
      );
    }
    return NextResponse.json({ success: true });
  }

  if (action === "publish_questionnaire") {
    const judul = String(body?.judul ?? "").trim();
    const kategori = String(body?.kategori ?? "Kesehatan Mental").trim();
    const deskripsi = String(body?.deskripsi ?? "").trim();
    const estimasiMenit = Math.max(1, Number(body?.estimasi_menit ?? 4) || 4);
    const questions = Array.isArray(body?.questions) ? body.questions : [];

    if (!judul || questions.length === 0) {
      return NextResponse.json(
        { error: "Judul angket dan minimal 1 pertanyaan wajib diisi." },
        { status: 400 }
      );
    }

    const { data: qData, error: qErr } = await auth.db
      .from("questionnaires")
      .insert({
        judul,
        kategori,
        deskripsi,
        estimasi_menit: estimasiMenit,
        is_active: true,
        created_by: auth.user.id,
      })
      .select("id")
      .single();

    if (qErr || !qData?.id) {
      return NextResponse.json(
        { error: `Gagal membuat angket: ${qErr?.message ?? "Unknown error"}` },
        { status: 400 }
      );
    }

    const { error: qsErr } = await auth.db.from("questions").insert(
      questions.map(
        (q: { aspect?: string; text?: string }, index: number) => ({
          questionnaire_id: qData.id,
          urutan: index + 1,
          aspek: String(q.aspect ?? "Refleksi Umum").trim() || "Refleksi Umum",
          pertanyaan: String(q.text ?? "").trim(),
        })
      )
    );

    if (qsErr) {
      return NextResponse.json(
        { error: `Gagal menyimpan daftar pertanyaan: ${qsErr.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, id: qData.id }, { status: 201 });
  }

  return NextResponse.json(
    { error: `Action "${action}" tidak dikenali.` },
    { status: 400 }
  );
}
