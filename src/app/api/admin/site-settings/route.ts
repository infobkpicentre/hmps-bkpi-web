import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = await request.json();
  const action = String(body?.action ?? "");

  if (action === "save_contact") {
    const kontak = {
      address: String(body?.address ?? "").trim(),
      maps_url: String(body?.maps_url ?? "").trim(),
      email: String(body?.email ?? "").trim(),
      instagram: String(body?.instagram ?? "").trim(),
      instagram_url: String(body?.instagram_url ?? "").trim(),
      whatsapp: String(body?.whatsapp ?? "").trim(),
      whatsapp_url: String(body?.whatsapp_url ?? "").trim(),
    };

    const { error } = await auth.db
      .from("organization_content")
      .update({
        kontak,
        updated_by: auth.user.id,
      })
      .eq("id", "main");

    if (error) {
      return NextResponse.json(
        { error: `Gagal menyimpan link kontak: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, kontak });
  }

  if (action === "create_faq") {
    const pertanyaan = String(body?.pertanyaan ?? "").trim();
    const jawaban = String(body?.jawaban ?? "").trim();
    const urutan = Number(body?.urutan ?? 10) || 10;
    const isActive = body?.is_active !== false;

    if (!pertanyaan || !jawaban) {
      return NextResponse.json(
        { error: "Pertanyaan dan jawaban FAQ wajib diisi." },
        { status: 400 }
      );
    }

    const { data, error } = await auth.db
      .from("site_faqs")
      .insert({
        pertanyaan,
        jawaban,
        urutan,
        is_active: isActive,
        created_by: auth.user.id,
      })
      .select("id, pertanyaan, jawaban, urutan, is_active")
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Gagal menambah FAQ: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ faq: data }, { status: 201 });
  }

  if (action === "update_faq") {
    const id = String(body?.id ?? "").trim();
    const pertanyaan = String(body?.pertanyaan ?? "").trim();
    const jawaban = String(body?.jawaban ?? "").trim();
    const urutan = Number(body?.urutan ?? 10) || 10;
    const isActive = body?.is_active !== false;

    if (!id || !pertanyaan || !jawaban) {
      return NextResponse.json(
        { error: "ID, pertanyaan, dan jawaban FAQ wajib diisi." },
        { status: 400 }
      );
    }

    const { data, error } = await auth.db
      .from("site_faqs")
      .update({
        pertanyaan,
        jawaban,
        urutan,
        is_active: isActive,
      })
      .eq("id", id)
      .select("id, pertanyaan, jawaban, urutan, is_active")
      .single();

    if (error) {
      return NextResponse.json(
        { error: `Gagal memperbarui FAQ: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ faq: data });
  }

  if (action === "delete_faq") {
    const id = String(body?.id ?? "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "ID FAQ wajib disertakan." },
        { status: 400 }
      );
    }

    const { error } = await auth.db.from("site_faqs").delete().eq("id", id);
    if (error) {
      return NextResponse.json(
        { error: `Gagal menghapus FAQ: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  }

  return NextResponse.json(
    { error: `Action "${action}" tidak dikenali.` },
    { status: 400 }
  );
}
