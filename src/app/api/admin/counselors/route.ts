import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";
import type { KategoriKonselor } from "@/lib/supabase/types";
import { normalizeWaNumber } from "@/lib/whatsapp";

/**
 * Helper untuk mengekstrak path file di dalam bucket `avatars` dari URL publik Supabase
 */
function extractAvatarPath(publicUrl: string | null | undefined): string | null {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/avatars/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

/**
 * Memastikan pemanggil API adalah user terautentikasi dengan role === 'admin'
 */
async function verifyAdminCaller() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      error: NextResponse.json(
        { error: "Supabase belum dikonfigurasi pada .env.local." },
        { status: 503 }
      ),
      supabase: null,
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
    };
  }

  return { error: null, supabase };
}

/**
 * POST /api/admin/counselors
 * Membuat akun Auth Konselor baru (Dosen / Konselor Sebaya), mengunggah foto ke bucket `avatars`,
 * dan menyimpan data lengkapnya ke tabel `profiles`.
 */
export async function POST(request: Request) {
  const { error: authError, supabase } = await verifyAdminCaller();
  if (authError || !supabase) return authError!;

  const adminClient = createServiceRoleClient();
  if (!adminClient) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum diatur di .env.local. Kunci ini diperlukan di server untuk membuat akun login konselor baru.",
      },
      { status: 503 }
    );
  }

  const formData = await request.formData();
  const nama = String(formData.get("nama") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "").trim();
  const nimAtauNidn = String(formData.get("nim_atau_nidn") ?? "").trim();
  const noWa = normalizeWaNumber(String(formData.get("no_wa") ?? ""));
  const kategori = String(
    formData.get("kategori_konselor") ?? "Dosen"
  ) as KategoriKonselor;
  const gelarAtauSemester = String(
    formData.get("gelar_atau_semester") ?? ""
  ).trim();
  const spesialisasi = String(formData.get("spesialisasi") ?? "").trim();
  const jadwal = String(
    formData.get("jadwal_ketersediaan") ?? "Senin & Rabu • 13.00 – 16.00 WIB"
  ).trim();
  const isActive = String(formData.get("is_active") ?? "true") === "true";
  const fallbackAvatar = String(formData.get("fallback_foto_url") ?? "");
  const fotoFile = formData.get("foto");

  if (!nama || !email || password.length < 6) {
    return NextResponse.json(
      {
        error:
          "Nama, email, dan password awal (minimal 6 karakter) wajib diisi.",
      },
      { status: 400 }
    );
  }

  // 1. Jika ada file foto diunggah, simpan ke bucket publik `avatars` (menggunakan sesi Admin sesuai RLS Storage)
  let fotoUrl = fallbackAvatar || null;

  if (fotoFile instanceof File && fotoFile.size > 0) {
    const ext = fotoFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const safeSlug = nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const filePath = `counselors/${Date.now()}-${safeSlug}.${ext}`;

    const arrayBuffer = await fotoFile.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, arrayBuffer, {
        contentType: fotoFile.type || "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Gagal mengunggah foto ke bucket avatars: ${uploadError.message}` },
        { status: 400 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);

    fotoUrl = publicUrlData.publicUrl;
  }

  // 2. Buat akun di auth.users melalui Admin API (tanpa memutus sesi login Admin)
  const { data: createdAuth, error: createUserError } =
    await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: {
        role: "konselor",
      },
      user_metadata: {
        nama,
        nim_atau_nidn: nimAtauNidn || null,
        no_wa: noWa || null,
        kategori_konselor: kategori,
        gelar_atau_semester: gelarAtauSemester,
        spesialisasi,
        jadwal_ketersediaan: jadwal,
        foto_url: fotoUrl,
        is_active: isActive,
      },
    });

  if (createUserError || !createdAuth.user) {
    return NextResponse.json(
      {
        error:
          createUserError?.message ?? "Gagal membuat akun autentikasi konselor.",
      },
      { status: 400 }
    );
  }

  // 3. Pastikan baris di public.profiles lengkap & sinkron
  const { data: savedProfile, error: profileError } = await adminClient
    .from("profiles")
    .upsert(
      {
        id: createdAuth.user.id,
        email,
        nama,
        nim_atau_nidn: nimAtauNidn || null,
        no_wa: noWa || null,
        role: "konselor",
        kategori_konselor: kategori,
        gelar_atau_semester: gelarAtauSemester,
        spesialisasi,
        jadwal_ketersediaan: jadwal,
        foto_url: fotoUrl,
        is_active: isActive,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (profileError) {
    return NextResponse.json(
      { error: `Gagal menyimpan profil konselor: ${profileError.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ profile: savedProfile }, { status: 201 });
}

/**
 * PATCH /api/admin/counselors
 * Memperbarui profil konselor yang sudah ada beserta penggantian foto di bucket `avatars` (opsional).
 */
export async function PATCH(request: Request) {
  const { error: authError, supabase } = await verifyAdminCaller();
  if (authError || !supabase) return authError!;

  const formData = await request.formData();
  const id = String(formData.get("id") ?? "").trim();
  const nama = String(formData.get("nama") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const nimAtauNidn = String(formData.get("nim_atau_nidn") ?? "").trim();
  const noWa = normalizeWaNumber(String(formData.get("no_wa") ?? ""));
  const kategori = String(
    formData.get("kategori_konselor") ?? "Dosen"
  ) as KategoriKonselor;
  const gelarAtauSemester = String(
    formData.get("gelar_atau_semester") ?? ""
  ).trim();
  const spesialisasi = String(formData.get("spesialisasi") ?? "").trim();
  const jadwal = String(formData.get("jadwal_ketersediaan") ?? "").trim();
  const isActive = String(formData.get("is_active") ?? "true") === "true";
  const existingFotoUrl = String(formData.get("existing_foto_url") ?? "");
  const fotoFile = formData.get("foto");

  if (!id || !nama) {
    return NextResponse.json(
      { error: "ID konselor dan nama lengkap wajib diisi." },
      { status: 400 }
    );
  }

  let fotoUrl = existingFotoUrl || null;

  if (fotoFile instanceof File && fotoFile.size > 0) {
    const ext = fotoFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const safeSlug = nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const filePath = `counselors/${Date.now()}-${safeSlug}.${ext}`;

    const arrayBuffer = await fotoFile.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, arrayBuffer, {
        contentType: fotoFile.type || "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Gagal mengunggah foto baru: ${uploadError.message}` },
        { status: 400 }
      );
    }

    // Hapus file foto lama dari bucket avatars jika sebelumnya tersimpan di bucket avatars
    const oldPath = extractAvatarPath(existingFotoUrl);
    if (oldPath) {
      await supabase.storage.from("avatars").remove([oldPath]);
    }

    const { data: publicUrlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);

    fotoUrl = publicUrlData.publicUrl;
  }

  const { data: updatedProfile, error: updateError } = await supabase
    .from("profiles")
    .update({
      nama,
      email: email || null,
      nim_atau_nidn: nimAtauNidn || null,
      no_wa: noWa || null,
      kategori_konselor: kategori,
      gelar_atau_semester: gelarAtauSemester,
      spesialisasi,
      jadwal_ketersediaan: jadwal,
      foto_url: fotoUrl,
      is_active: isActive,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (updateError) {
    return NextResponse.json(
      { error: `Gagal memperbarui profil konselor: ${updateError.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ profile: updatedProfile });
}

/**
 * DELETE /api/admin/counselors?id=<uuid>
 * Menghapus foto dari bucket `avatars` dan menghapus akun konselor dari `auth.users` & `profiles`.
 */
export async function DELETE(request: Request) {
  const { error: authError, supabase } = await verifyAdminCaller();
  if (authError || !supabase) return authError!;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Parameter id konselor wajib disertakan." },
      { status: 400 }
    );
  }

  // Ambil foto_url terlebih dahulu untuk dibersihkan dari bucket avatars
  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("foto_url")
    .eq("id", id)
    .single();

  const avatarPath = extractAvatarPath(targetProfile?.foto_url);
  if (avatarPath) {
    await supabase.storage.from("avatars").remove([avatarPath]);
  }

  const adminClient = createServiceRoleClient();
  if (adminClient) {
    const { error: deleteAuthErr } =
      await adminClient.auth.admin.deleteUser(id);
    if (deleteAuthErr) {
      return NextResponse.json(
        { error: `Gagal menghapus akun konselor: ${deleteAuthErr.message}` },
        { status: 400 }
      );
    }
  } else {
    const { error: deleteProfileErr } = await supabase
      .from("profiles")
      .delete()
      .eq("id", id);
    if (deleteProfileErr) {
      return NextResponse.json(
        { error: deleteProfileErr.message },
        { status: 400 }
      );
    }
  }

  return NextResponse.json({ success: true });
}
