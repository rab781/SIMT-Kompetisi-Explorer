import type { LombaFacts } from "@portal-lomba/domain";

export type SourceRef = { externalId: string; url: string };

export type DiscoverContext = {
  get(url: string): Promise<string>;
  /** Panggil bila sumber menyebutkan jumlah totalnya, agar data yang tidak lengkap ketahuan. */
  expectTotal(total: number): void;
};

/** Adapter hanya mencari dan membaca. Robots, jeda, validasi, dan penyimpanan ditangani core. */
export interface SourceAdapter {
  /** Sama dengan `sources.id`. */
  id: string;
  /** Domain yang boleh diminta, ditulis lengkap dengan subdomainnya. */
  hosts: readonly string[];
  discover(ctx: DiscoverContext): AsyncIterable<SourceRef>;
  /** Nilai yang tidak ditemukan diisi `null`, tidak ditebak. Lempar galat bila format halaman tidak dikenali. */
  parse(ref: SourceRef, body: string): LombaFacts;
}
