"use server";

import { lombaEditSchema, lombaSlug, uniqueSlug } from "@portal-lomba/domain";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/ui/form-context";
import { fieldErrors, readLombaForm, readText } from "@/features/lomba/lomba-form";
import { requireAdmin, sessionDb } from "@/lib/session";
import { toColumns } from "./columns";
import { getAdminLomba, isUuid } from "./queries";

type DbError = { code: string; message: string };

/** Kode PTxxx berasal dari fungsi admin_* dan pesannya memang ditulis untuk admin. */
function failure(error: DbError): FormState {
  if (error.code.startsWith("PT")) return { message: `${error.message}. Muat ulang halaman untuk melihat keadaan terbaru.` };
  console.error("Aksi admin gagal", error.code, error.message);
  if (error.code === "23505") return { message: "Data ini sudah tersimpan. Muat ulang halaman, lalu coba lagi." };
  if (error.code === "23514") return { message: "Ada nilai yang saling bertentangan. Periksa kembali isiannya." };
  return { message: "Perubahan belum tersimpan karena ada gangguan. Coba lagi." };
}
const invalid: FormState = { message: "Data yang dikirim tidak dikenali. Muat ulang halaman." };

export async function signIn(_state: FormState, data: FormData): Promise<FormState> {
  const email = readText(data, "email");
  const password = data.get("password");
  if (!email || typeof password !== "string" || !password) return { message: "Isi email dan kata sandi." };
  const db = await sessionDb();
  const { data: auth, error } = await db.auth.signInWithPassword({ email, password });
  if (error) {
    return { message: error.status === 429 ? "Terlalu banyak percobaan. Coba lagi beberapa menit lagi." : "Email atau kata sandi salah." };
  }
  const { data: admin } = await db.from("admins").select("user_id").eq("user_id", auth.user.id).maybeSingle();
  if (!admin) {
    await db.auth.signOut({ scope: "local" });
    return { message: "Akun ini bukan admin." };
  }
  redirect("/admin");
}

export async function signOut() {
  await (await sessionDb()).auth.signOut({ scope: "local" });
  redirect("/admin/masuk");
}

/** Menyimpan lomba baru, suntingan, atau persetujuan tinjauan. */
export async function saveLomba(
  ids: { lombaId: string | null; reviewId: string | null }, _state: FormState, data: FormData,
): Promise<FormState> {
  const { db } = await requireAdmin();
  if ([ids.lombaId, ids.reviewId].some((id) => id !== null && !isUuid(id))) return invalid;

  const openToStudents = readText(data, "openToStudents");
  const parsed = lombaEditSchema.safeParse({
    ...readLombaForm(data),
    openToStudents: openToStudents === "" ? null : openToStudents === "yes",
    publicationStatus: readText(data, "publicationStatus"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error.issues) };
  const edit = parsed.data;

  const organizer = readText(data, "organizer");
  const newOrganizer = organizer === "new";
  if (newOrganizer && !edit.organizerName) return { errors: { organizerName: "Isi nama untuk membuat profil penyelenggara" } };
  if (organizer && !newOrganizer && !isUuid(organizer)) return invalid;
  const website = readText(data, "organizerWebsite");
  if (newOrganizer && website && !/^https?:\/\/\S+$/i.test(website)) {
    return { errors: { organizerWebsite: "Isi tautan lengkap yang diawali https://" } };
  }

  const previous = ids.lombaId ? await getAdminLomba(ids.lombaId) : null;
  const columns = toColumns(edit, newOrganizer ? null : organizer || null, previous);
  let slug: string | undefined;
  if (!ids.lombaId) {
    const base = lombaSlug(edit.title, columns.edition_year);
    const taken = await db.from("lomba").select("slug").like("slug", `${base}%`);
    if (taken.error) return failure(taken.error);
    slug = uniqueSlug(base, new Set(taken.data.map((row) => row.slug as string)));
  }

  const { data: id, error } = await db.rpc("admin_save_lomba", {
    p_lomba: { ...columns, slug },
    p_id: ids.lombaId,
    p_review_id: ids.reviewId,
    p_new_organizer: newOrganizer,
    p_organizer_website: website || null,
    p_verified: data.get("verified") === "yes",
  });
  if (error) return failure(error);
  redirect(ids.reviewId ? "/admin?pesan=disetujui" : `/admin/lomba/${id}?pesan=tersimpan`);
}

export async function resolveReview(
  input: { reviewId: string; approve: boolean; archive: boolean },
): Promise<FormState> {
  const { db } = await requireAdmin();
  if (!isUuid(input.reviewId)) return invalid;
  const { error } = await db.rpc("admin_resolve_review", {
    p_review_id: input.reviewId, p_approve: input.approve === true, p_archive: input.archive === true,
  });
  if (error) return failure(error);
  redirect(`/admin?pesan=${input.approve ? "disetujui" : "ditolak"}`);
}

export async function attachSubmission(
  input: { reviewId: string; lombaId: string },
): Promise<FormState> {
  const { db } = await requireAdmin();
  if (!isUuid(input.reviewId) || !isUuid(input.lombaId)) return invalid;
  const { error } = await db.rpc("admin_attach_submission", { p_review_id: input.reviewId, p_lomba_id: input.lombaId });
  if (error) return failure(error);
  redirect(`/admin/lomba/${input.lombaId}?pesan=digabung`);
}

export async function mergeLomba(
  input: { fromId: string; intoId: string; reviewId: string | null },
): Promise<FormState> {
  const { db } = await requireAdmin();
  if (!isUuid(input.fromId) || !isUuid(input.intoId) || (input.reviewId !== null && !isUuid(input.reviewId))) return invalid;
  const { error } = await db.rpc("admin_merge_lomba", { p_from: input.fromId, p_into: input.intoId, p_review_id: input.reviewId });
  if (error) return failure(error);
  redirect(`/admin/lomba/${input.intoId}?pesan=digabung`);
}
