import Link from "next/link";
import { SubmitButton } from "@/components/ui/action-form";
import { TextField } from "@/components/ui/form-controls";
import { link } from "@/components/ui/styles";
import { requireEnv } from "@/lib/env";
import { TurnstileWidget } from "./turnstile";

export function ContactFields({ submitLabel }: { submitLabel: string }) {
  return (
    <>
      <TextField
        label="Email Anda"
        name="contactEmail"
        type="email"
        autoComplete="email"
        required
        hint="Hanya dilihat admin untuk menanyakan kiriman ini, dan dihapus 90 hari setelah kiriman selesai diproses."
      />
      <TurnstileWidget siteKey={requireEnv("TURNSTILE_SITE_KEY")} />
      <p>
        Dengan mengirim formulir ini, Anda menyetujui pemakaian email dan isi kiriman sesuai{" "}
        <Link href="/privasi" className={link}>Kebijakan privasi</Link>.
      </p>
      <SubmitButton>{submitLabel}</SubmitButton>
    </>
  );
}
