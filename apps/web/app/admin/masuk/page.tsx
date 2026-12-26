import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/ui/action-form";
import { TextField } from "@/components/ui/form-controls";
import { page, pageTitle } from "@/components/ui/styles";
import { signIn } from "@/features/admin/actions";

export const metadata: Metadata = { title: "Masuk admin", robots: { index: false } };

export default async function SignInPage({ searchParams }: PageProps<"/admin/masuk">) {
  const { ditolak } = await searchParams;
  return (
    <div className={page}>
      <div className="max-w-md">
        <h1 className={`${pageTitle} mb-6`}>Masuk admin</h1>
        {ditolak && <p className="mb-5 border-l-8 border-danger bg-muted p-4 font-semibold">Akun yang sedang masuk bukan admin.</p>}
        <ActionForm action={signIn}>
          <TextField label="Email" name="email" type="email" autoComplete="username" required />
          <TextField label="Kata sandi" name="password" type="password" autoComplete="current-password" required />
          <SubmitButton>Masuk</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
