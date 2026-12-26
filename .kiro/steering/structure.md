# Struktur Proyek

```text
.
├── .github/workflows/     # ci.yml, scrape.yml
├── .kiro/                 # steering, agents, specs
├── apps/web/
│   ├── app/               # route Next.js
│   ├── components/
│   ├── features/          # lomba/, tim/, admin/ (query, action, UI per fitur)
│   └── e2e/
├── packages/
│   ├── db/                # skema Drizzle dan test database
│   ├── domain/            # skema Zod dan aturan murni (status, dedup, slug)
│   └── scraper/
│       ├── src/core/          # fetcher, transport, runner, store, report
│       ├── src/sources/<id>/  # adapter.ts, fixtures/, adapter.test.ts; daftarkan di sources/index.ts
│       └── test/              # test runner pada database lokal
├── supabase/migrations/   # tabel, fungsi, dan kebijakan RLS (sumber kebenaran)
├── data/                  # lomba awal yang diperiksa manual
├── scripts/               # pembuatan admin dan impor lomba awal
├── docs/
└── legacy/                # kode Python lama, hanya rujukan
```

## Aturan
- `domain` tidak boleh mengimpor `db`, `scraper`, atau `web`.
- `web` tidak boleh mengimpor `scraper`; keduanya bertemu di database.
- Satu sumber sama dengan satu folder adapter dengan fixture sendiri.
- Aturan bisnis ditulis sebagai fungsi murni di `domain`, bukan di komponen atau route.
- Test diletakkan di samping berkas yang diuji.
- Database, CSV hasil scraping, dan cache tidak di-commit. Fixture kecil boleh.
