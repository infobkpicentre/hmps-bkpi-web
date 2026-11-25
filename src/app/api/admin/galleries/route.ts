import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function extractAvatarPath(publicUrl: string | null | undefined): string | null {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/avatars/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

async function verifyAdminCaller() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      error: NextResponse.json(
        { error: "Supabase belum dikonfigurasi pada .env.local." },
        { status: 503 }
      ),
      supabase: null,
      userId: null,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Sesi tidak ditemukan. Silakan login kembali." },
        { status: 401 }
      ),
      supabase: null,
      userId: null,
    };
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (callerProfile?.role !== "admin") {
    return {
      error: NextResponse.json(
        { error: "Akses ditolak. Hanya Admin yang diizinkan." },
        { status: 403 }
      ),
      supabase: null,
      userId: null,
    };
  }

  return { error: null, supabase, userId: user.id };
}

/**
 * POST /api/admin/galleries
 * Mengunggah beberapa foto sekaligus ke bucket publik `avatars` (folder `galleries/`)
 * dan menyimpan datanya ke tabel `organization_galleries`.
 * Kolom judul, deskripsi, dan tanggal_kegiatan bersifat opsional (boleh kosong / null).
 */
export async function POST(request: Request) {
  const { error: authError, supabase, userId } = await verifyAdminCaller();
  if (authError || !supabase || !userId) return authError!;

  const formData = await request.formData();
  const files = formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  if (files.length === 0) {
    return NextResponse.json(
      { error: "Minimal 1 foto dokumentasi wajib dipilih untuk diunggah." },
      { status: 400 }
    );
  }

  const rawJudul = String(formData.get("judul") ?? "").trim();
  const rawDeskripsi = String(formData.get("deskripsi") ?? "").trim();
  const rawTanggal = String(formData.get("tanggal_kegiatan") ?? "").trim();

  const uploadedUrls: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const safeName = file.name
      .replace(/\.[^/.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40);

    const filePath = `galleries/${Date.now()}-${i}-${safeName || "foto"}.${ext}`;
    const buffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: file.type || "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error: `Gagal mengunggah file "${file.name}" ke bucket avatars: ${uploadError.message}`,
        },
        { status: 400 }
      );
    }

    const { data: urlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);
    uploadedUrls.push(urlData.publicUrl);
  }

  const { data: inserted, error: insertError } = await supabase
    .from("organization_galleries")
    .insert({
      image_urls: uploadedUrls,
      judul: rawJudul || null,
      deskripsi: rawDeskripsi || null,
      tanggal_kegiatan: rawTanggal || null,
      created_by: userId,
    })
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json(
      { error: `Gagal menyimpan galeri ke database: ${insertError.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ gallery: inserted }, { status: 201 });
}

/**
 * DELETE /api/admin/galleries?id=<uuid>
 * Menghapus semua file foto terkait dari bucket `avatars` dan baris dari `organization_galleries`.
 */
export async function DELETE(request: Request) {
  const { error: authError, supabase } = await verifyAdminCaller();
  if (authError || !supabase) return authError!;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Parameter id galeri wajib disertakan." },
      { status: 400 }
    );
  }

  const { data: target } = await supabase
    .from("organization_galleries")
    .select("image_urls")
    .eq("id", id)
    .single();

  if (target?.image_urls && Array.isArray(target.image_urls)) {
    const pathsToRemove = target.image_urls
      .map((url: string) => extractAvatarPath(url))
      .filter((p: string | null): p is string => Boolean(p));

    if (pathsToRemove.length > 0) {
      await supabase.storage.from("avatars").remove(pathsToRemove);
    }
  }

  const { error: deleteError } = await supabase
    .from("organization_galleries")
    .delete()
    .eq("id", id);

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
