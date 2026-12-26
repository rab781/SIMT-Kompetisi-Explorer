import { page, pageTitle } from "@/components/ui/styles";

export default function Loading() {
  return (
    <div className={page}>
      <p className={pageTitle}>Lomba yang masih buka</p>
      <p role="status" className="mt-6">
        Memuat lomba…
      </p>
    </div>
  );
}
