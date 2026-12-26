const MESSAGES: Record<string, string> = {
  tersimpan: "Perubahan tersimpan.",
  disetujui: "Tinjauan disetujui.",
  ditolak: "Tinjauan ditolak.",
  digabung: "Data digabungkan ke lomba ini.",
};

/** Hasil aksi sebelumnya, dari parameter ?pesan=. */
export function ResultMessage({ code }: { code: string | string[] | undefined }) {
  const text = typeof code === "string" && Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : null;
  return text && <p role="status" className="mb-6 border-l-8 border-primary bg-muted p-4 font-semibold">{text}</p>;
}
