"use server";

import { submissionSchema } from "@portal-lomba/domain";
import type { FormState } from "@/components/ui/form-context";
import { fieldErrors, readLombaForm, readText } from "@/features/lomba/lomba-form";
import { serverDb } from "@/lib/supabase";
import { passesTurnstile, senderHash } from "./protection";
import { slugFromInput } from "./slug-input";

function readSubmission(kind: string, data: FormData) {
  const contactEmail = readText(data, "contactEmail");
  if (kind === "new") {
    const facts = readLombaForm(data);
    return {
      ...facts,
      kind,
      contactEmail,
      // Isian wajib dikirim sebagai teks kosong agar mendapat pesan galat yang jelas.
      organizerName: facts.organizerName ?? "",
      officialUrl: facts.officialUrl ?? "",
      registrationClosesAt: facts.registrationClosesAt ?? "",
      openToStudents: true,
    };
  }
  const request = { kind, contactEmail, lombaSlug: slugFromInput(readText(data, "lombaSlug")), message: readText(data, "message") };
  return kind === "correction" ? { ...request, evidenceUrl: readText(data, "evidenceUrl") || null } : request;
}

export async function submitForm(kind: "new" | "correction" | "removal", _state: FormState, data: FormData): Promise<FormState> {
  const parsed = submissionSchema.safeParse(readSubmission(kind, data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error.issues) };
  if (!(await passesTurnstile(readText(data, "cf-turnstile-response")))) {
    return { tokenUsed: true, message: "Pemeriksaan keamanan belum berhasil. Tunggu sampai selesai, lalu kirim lagi." };
  }

  const { contactEmail, kind: validKind, ...payload } = parsed.data;
  const { data: reference, error } = await serverDb().rpc("create_submission", {
    p_kind: validKind,
    p_payload: payload,
    p_contact_email: contactEmail,
    p_ip_hash: await senderHash(),
  });
  if (error?.code === "PT429") return { tokenUsed: true, message: "Sudah terlalu banyak kiriman dari jaringan ini. Coba lagi satu jam lagi." };
  if (error?.code === "PT404") return { tokenUsed: true, errors: { lombaSlug: "Lomba ini tidak ditemukan di portal" } };
  if (error) {
    console.error("Kiriman gagal disimpan", error.code);
    return { tokenUsed: true, message: "Kiriman belum tersimpan karena ada gangguan. Coba lagi beberapa saat lagi." };
  }
  return {
    done: {
      title: `Kiriman diterima dengan nomor ${reference}`,
      text: "Simpan nomor ini. Admin akan memeriksa kiriman Anda sebelum ada yang berubah di portal.",
    },
  };
}
