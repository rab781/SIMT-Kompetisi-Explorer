import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_WORD, SENDER_EMAIL, USER_EMAIL, WORD } from "./seed";

// Alurnya panjang dan menunggu widget Turnstile dari jaringan sampai dua kali.
test.setTimeout(90_000);

async function signIn(page: Page, email: string) {
  await page.goto("/admin/masuk");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Kata sandi").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: "Masuk" }).click();
}
const signInAsAdmin = async (page: Page) => {
  await signIn(page, ADMIN_EMAIL);
  await expect(page.getByRole("heading", { name: "Tinjauan", level: 1 })).toBeVisible();
};
/** Kunci uji Turnstile mengisi token ini setelah widget selesai dimuat. */
const waitForTurnstile = (page: Page) =>
  expect(page.locator('[name="cf-turnstile-response"]')).toHaveValue(/.+/, { timeout: 20_000 });
const dateInput = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .exclude('iframe[src*="challenges.cloudflare.com"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, target: nodes.map((node) => node.target) }))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
}

test("kirim lomba, setujui, lalu terbit", async ({ page }, info) => {
  const title = `${ADMIN_WORD} Robotika ${info.project.name}`;
  await page.goto("/kirim-lomba");
  await page.getByRole("button", { name: "Kirim lomba" }).click();
  await expect(page.getByText("Isi minimal 3 karakter")).toBeVisible();
  await expect(page.getByLabel("Judul lomba")).toBeFocused();
  await expectAccessible(page);

  await page.getByLabel("Judul lomba").fill(title);
  await page.getByLabel("Nama penyelenggara").fill(`Himpunan ${title}`);
  await page.getByLabel("Situs resmi lomba").fill(`https://lomba.test/robotika-${info.project.name}`);
  await page.getByLabel("Teknologi").check();
  await page.getByLabel("Tenggat pendaftaran").fill(dateInput(10));
  await page.getByLabel("S1", { exact: true }).check();
  await page.getByLabel("Email Anda").fill("bukan-email");
  await waitForTurnstile(page);
  await page.getByRole("button", { name: "Kirim lomba" }).click();
  await expect(page.getByText("Isi alamat email yang valid")).toBeVisible();
  await expect(page.getByLabel("Judul lomba")).toHaveValue(title);

  await page.getByLabel("Email Anda").fill(SENDER_EMAIL);
  await waitForTurnstile(page);
  await page.getByRole("button", { name: "Kirim lomba" }).click();
  await expect(page.getByRole("heading", { name: /Kiriman diterima dengan nomor L-[0-9A-F]{10}/ })).toBeVisible();

  await page.goto(`/lomba?q=${encodeURIComponent(title)}`);
  await expect(page.getByRole("link", { name: title, exact: true })).toHaveCount(0);

  await signInAsAdmin(page);
  await page.getByRole("link", { name: title }).click();
  await expect(page.getByText(SENDER_EMAIL)).toBeVisible();
  await expect(page.getByLabel("Tenggat pendaftaran")).toHaveValue(dateInput(10));
  await expectAccessible(page);
  await page.getByRole("button", { name: "Simpan dan setujui" }).click();
  await expect(page.getByText("Tinjauan disetujui.")).toBeVisible();

  await page.goto(`/lomba?q=${encodeURIComponent(title)}`);
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(page.getByRole("link", { name: "Kiriman penyelenggara" })).toBeVisible();
});

test("permintaan penghapusan mengarsipkan lomba setelah disetujui", async ({ page }, info) => {
  const slug = `uji-e2e-hapus-${info.project.name}`;
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto(`/lomba/${slug}`);
  await page.getByRole("link", { name: "Kirim koreksi untuk lomba ini" }).click();
  await expectAccessible(page);
  await page.getByRole("main").getByRole("link", { name: /Minta penghapusan/ }).click();
  await expect(page.getByLabel("Alamat halaman lomba di portal ini")).toHaveValue(slug);
  await page.getByLabel(/Mengapa lomba ini/).fill("Lomba dibatalkan panitia.");
  await page.getByLabel("Email Anda").fill(SENDER_EMAIL);
  await waitForTurnstile(page);
  await page.getByRole("button", { name: "Kirim permintaan" }).click();
  await expect(page.getByRole("heading", { name: /Kiriman diterima/ })).toBeVisible();

  await signInAsAdmin(page);
  await page.getByRole("link", { name: `${ADMIN_WORD} Hapus ${info.project.name}` }).click();
  await expect(page.getByText("Lomba dibatalkan panitia.")).toBeVisible();
  await page.getByRole("button", { name: "Setujui dan arsipkan lomba" }).click();
  await expect(page.getByText("Tinjauan disetujui.")).toBeVisible();
  expect((await page.request.get(`/lomba/${slug}`)).status()).toBe(404);
});

test("ubah lomba mengunci nilai, gabung mengalihkan alamat, dan riwayat mencatatnya", async ({ page }, info) => {
  const name = info.project.name;
  page.on("dialog", (dialog) => dialog.accept());
  await signInAsAdmin(page);
  await page.goto(`/admin/lomba?q=${ADMIN_WORD}+Duplikat+2027+${name}`);
  await page.getByRole("main").getByRole("listitem").getByRole("link").first().click();
  await page.getByRole("combobox", { name: "Biaya" }).selectOption("Gratis");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Perubahan tersimpan.")).toBeVisible();
  await expect(page.getByText(/tidak akan ditimpa data sumber: biaya$/)).toBeVisible();

  await page.getByRole("link", { name: /bandingkan dengan/ }).click();
  await expect(page.getByRole("row", { name: /Biaya \(berbeda\)/ })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Gabungkan", exact: true }).click();
  await expect(page.getByText("Data digabungkan ke lomba ini.")).toBeVisible();

  const responses = await Promise.all(["asli", "ganda"].map((copy) => page.request.get(`/lomba/uji-e2e-${copy}-${name}`, { maxRedirects: 0 })));
  expect(responses.map((response) => response.status()).sort()).toEqual([200, 308]);

  await page.goto("/admin/riwayat");
  await expect(page.getByText(`Penguji E2E: mengubah lomba “${ADMIN_WORD} Duplikat 2027 ${name}”`).first()).toBeVisible();
  await expectAccessible(page);
  await page.goto("/admin/sumber");
  await expect(page.getByRole("cell", { name: "Situs resmi penyelenggara" })).toBeVisible();
  await expectAccessible(page);
});

test("admin menambah lomba yang nilainya belum lengkap", async ({ page }, info) => {
  await signInAsAdmin(page);
  await page.goto("/admin/lomba/baru");
  await page.getByLabel("Judul lomba").fill(`${ADMIN_WORD} Manual ${info.project.name}`);
  await page.getByRole("button", { name: "Tambah lomba" }).click();
  await expect(page.getByText("Lomba terbit harus menerima mahasiswa")).toBeVisible();
  await page.getByLabel("Menerima mahasiswa").selectOption("Ya");
  await page.getByRole("button", { name: "Tambah lomba" }).click();
  await page.getByRole("link", { name: "Lihat halaman publik" }).click();
  await expect(page.getByText("Tenggat belum diketahui")).toBeVisible();
});

test("tinjauan dari scraper menampilkan asal data dan penurunan jumlah", async ({ page }, info) => {
  await signInAsAdmin(page);
  await page.getByRole("link", { name: `${ADMIN_WORD} Sumber ${info.project.name}` }).click();
  await expect(page.getByRole("link", { name: `https://sumber.test/${info.project.name}` })).toBeVisible();
  await expect(page.getByText("30 Oktober 2027")).toBeVisible();
  await expectAccessible(page);

  await page.goto("/admin");
  await page.getByRole("link", { name: `Sumber ${WORD}` }).first().click();
  await expect(page.getByText("Turun dari 40 menjadi 12")).toBeVisible();
  await expectAccessible(page);
});

test("selain admin ditolak di server", async ({ page }) => {
  for (const path of ["/admin", "/admin/lomba", "/admin/lomba/baru", "/admin/sumber", "/admin/riwayat"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL("/admin/masuk");
  }
  await expectAccessible(page);
  await signIn(page, USER_EMAIL);
  await expect(page.getByText("Akun ini bukan admin.")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL("/admin/masuk");

  await signInAsAdmin(page);
  const cookies = (await page.context().cookies()).filter((cookie) => cookie.name.startsWith("sb-"));
  expect(cookies.length).toBeGreaterThan(0);
  expect(cookies.every((cookie) => cookie.httpOnly)).toBe(true);
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL("/admin/masuk");
  await page.goto("/admin");
  await expect(page).toHaveURL("/admin/masuk");
});
