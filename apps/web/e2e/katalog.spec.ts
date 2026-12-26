import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { BROKEN_PORT, ORGANIZER_ID, WORD } from "./seed";

const results = (page: Page) => page.getByRole("region", { name: "Hasil pencarian" });
const openFilters = async (page: Page) => {
  const toggle = page.getByRole("button", { name: /Buka filter/ });
  if (await toggle.isVisible()) await toggle.click();
};

test("cari dari beranda, saring, lalu buka detail", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await page.getByLabel("Judul, penyelenggara, atau bidang").fill(`lomba ${WORD}`);
  await page.getByRole("button", { name: "Cari lomba" }).click();
  await expect(results(page).getByRole("status")).toHaveText("25 lomba, tenggat terdekat lebih dulu");
  await expect(results(page).getByRole("heading").first()).toHaveText(`${WORD} Esai Nasional`);

  await openFilters(page);
  await page.getByLabel("S1", { exact: true }).check();
  await page.getByLabel("Provinsi").selectOption("Jawa Timur");
  await page.getByRole("button", { name: "Tampilkan lomba" }).click();
  await expect(results(page).getByRole("status")).toHaveText(/^1 lomba/);
  await expect(page).toHaveURL(`/lomba?q=lomba+${WORD}&jenjang=s1&provinsi=35`);

  await page.getByRole("link", { name: `${WORD} Esai Nasional` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${WORD} Esai Nasional`);
});

test("filter mengembalikan ke halaman 1 dan isian mengikuti URL", async ({ page }) => {
  await page.goto(`/lomba?q=${WORD}`);
  await page.getByRole("link", { name: "Berikutnya" }).click();
  await expect(page.getByText("Halaman 2 dari 2")).toBeVisible();
  await expect(results(page).getByRole("listitem").filter({ hasText: "Tenggat" })).toHaveCount(5);

  await openFilters(page);
  await page.getByLabel("Debat", { exact: true }).check();
  await page.getByRole("button", { name: "Tampilkan lomba" }).click();
  await expect(results(page).getByRole("status")).toHaveText(/^24 lomba/);
  await expect(page.getByText("Halaman 1 dari 2")).toBeVisible();

  await page.getByRole("link", { name: "Hapus filter Debat" }).click();
  await expect(results(page).getByRole("status")).toHaveText(/^25 lomba/);
  await expect(page.getByLabel("Debat", { exact: true })).not.toBeChecked();
  await page.goBack();
  await expect(results(page).getByRole("status")).toHaveText(/^24 lomba/);
  await expect(page.getByLabel("Debat", { exact: true })).toBeChecked();
});

test("hasil kosong, filter asing, dan halaman terlalu jauh tetap memberi jalan keluar", async ({ page }) => {
  await page.goto("/lomba?q=qqqqwwwwzzzz&biaya=aneh");
  await expect(page.getByRole("heading", { name: "Tidak ada lomba yang cocok" })).toBeVisible();
  await page.getByRole("link", { name: "Tampilkan semua lomba" }).click();
  await expect(page).toHaveURL("/lomba");

  await page.goto(`/lomba?q=${WORD}&page=99`);
  await page.getByRole("link", { name: "Ke halaman pertama" }).click();
  await expect(results(page).getByRole("status")).toHaveText(/^25 lomba/);
});

test("detail memuat fakta, sumber, metadata, dan data Event", async ({ page }) => {
  await page.goto("/lomba/uji-e2e-lengkap");
  for (const text of [
    "Masih buka", "3 hari lagi", "S1, D4", "Karya tulis", "Rp50.000 sampai Rp100.000", "Tim, 2 sampai 3 orang",
    "Daring dan luring", "Jawa Timur",
  ].map((value) => (value === "S1, D4" ? /S1, D4|D4, S1/ : value))) {
    await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "Buka situs resmi" })).toHaveAttribute("href", "https://lomba.test/esai");
  await expect(page.getByRole("link", { name: `Sumber ${WORD}` })).toHaveAttribute("href", "https://sumber.test/esai");
  await expect(page.getByText(/belum dicek ulang/)).toHaveCount(0);
  await expect(page).toHaveTitle(`${WORD} Esai Nasional | Portal Lomba Mahasiswa`);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/lomba\/uji-e2e-lengkap$/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", `${WORD} Esai Nasional`);
  const event = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(event).toMatchObject({ "@type": "Event", organizer: { name: `Himpunan ${WORD}` } });
});

test("nilai kosong ditulis Belum diketahui dan data lama diberi peringatan", async ({ page }) => {
  await page.goto("/lomba/uji-e2e-minim");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${WORD} </script><b>Minim</b>`);
  await expect(page.getByText("Tenggat belum diketahui")).toBeVisible();
  await expect(page.getByText("Masih buka")).toHaveCount(0);
  await expect(page.getByText("Belum diketahui", { exact: true })).toHaveCount(12);
  await expect(page.getByText(/belum dicek ulang selama lebih dari 14 hari/)).toBeVisible();
  const event = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(event.name).toBe(`${WORD} </script><b>Minim</b>`);
});

test("penyelenggara menampilkan semua lomba terbitnya", async ({ page }) => {
  await page.goto("/lomba/uji-e2e-lengkap");
  await page.getByRole("link", { name: `Himpunan ${WORD}` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Himpunan ${WORD}`);
  await expect(page.getByRole("link", { name: "himpunan.test" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3 })).toHaveText([`${WORD} Esai Nasional`, `${WORD} Sudah Lewat`]);
  await expect(page.getByText("Sudah ditutup")).toBeVisible();
});

test("halaman informasi terbuka dari footer dan menampilkan pengelola", async ({ page, context }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  await footer.getByRole("link", { name: "Tentang data" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tentang data");
  await expect(page.getByText("Saat ini belum ada.")).toBeVisible();
  for (const name of ["Kebijakan privasi", "Kontak"]) {
    await footer.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByText("dikelola oleh Pengelola Uji")).toBeVisible();
    await expect(page.getByRole("link", { name: "pengelola@test.invalid" }).first()).toHaveAttribute("href", "mailto:pengelola@test.invalid");
  }
  await page.goto("/kirim-lomba");
  await expect(page.getByRole("main").getByRole("link", { name: "Kebijakan privasi" })).toHaveAttribute("href", "/privasi");
  // Kebijakan privasi menyatakan portal tidak memasang cookie untuk pengunjung.
  expect((await context.cookies()).filter((cookie) => cookie.domain === "localhost")).toEqual([]);
});

test("alamat yang tidak ada menjawab 404", async ({ request }) => {
  for (const path of ["/lomba/tidak-ada", "/lomba/uji-e2e-pending", "/penyelenggara/bukan-uuid", `/penyelenggara/${ORGANIZER_ID.replace("e2e0", "ffff")}`]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("semua halaman mengirim header keamanan dan tidak melanggar kebijakannya", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy") && !message.location().url.includes("challenges.cloudflare.com")) {
      violations.push(message.text());
    }
  });
  for (const path of ["/", "/lomba", "/lomba/uji-e2e-lengkap", "/kirim-lomba", "/admin/masuk", "/tidak-ada"]) {
    const headers = (await page.goto(path, { waitUntil: "load" }))!.headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], path).not.toContain("unsafe-eval");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
  expect(violations).toEqual([]);
});

test("database mati menampilkan halaman galat dengan tombol coba lagi", async ({ page }) => {
  await page.goto(`http://localhost:${BROKEN_PORT}/lomba`);
  await expect(page.getByRole("heading", { name: "Data lomba tidak dapat dimuat" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Coba lagi" })).toBeVisible();
});

for (const path of ["/", `/lomba?q=${WORD}&bidang=debat`, "/lomba?q=qqqqwwwwzzzz", "/lomba/uji-e2e-lengkap", "/lomba/uji-e2e-minim", `/penyelenggara/${ORGANIZER_ID}`, "/tentang-data", "/privasi", "/kontak", "/tidak-ada"]) {
  test(`aksesibilitas dan lebar layar ${path}`, async ({ page }) => {
    await page.goto(path);
    if (path.startsWith("/lomba?")) await openFilters(page);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    expect(violations.map(({ id, nodes }) => ({ id, target: nodes.map((node) => node.target) }))).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });
}

test("isian yang difokus dengan keyboard tidak tertutup tombol", async ({ page }) => {
  await page.goto("/lomba");
  await openFilters(page);
  await page.getByRole("checkbox", { name: "D3" }).focus();
  const submit = page.getByRole("button", { name: "Tampilkan lomba" });
  // 4 jenjang, 16 bidang, dan 4 pilihan; berhenti sebelum tombol.
  for (let n = 1; n < 24; n++) {
    await page.keyboard.press("Tab");
    const control = (await page.locator(":focus").boundingBox())!;
    expect(control.y + control.height, `isian ke-${n + 1}`).toBeLessThanOrEqual((await submit.boundingBox())!.y);
  }
  await page.keyboard.press("Tab");
  await expect(submit).toBeFocused();
});
