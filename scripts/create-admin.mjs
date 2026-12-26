// Membuat akun admin. Kata sandi dibuat acak dan hanya ditampilkan sekali di terminal ini.
// Pemakaian: npm run admin:create -- email@contoh.id "Nama Admin"
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [email, name] = process.argv.slice(2);
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!email || !name) throw new Error('Pemakaian: npm run admin:create -- email@contoh.id "Nama Admin"');
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) throw new Error("Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di apps/web/.env.local.");

const db = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const password = randomBytes(15).toString("base64url");
const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
if (error) throw new Error(`Akun gagal dibuat: ${error.message}`);
const saved = await db.from("admins").insert({ user_id: data.user.id, name });
if (saved.error) throw new Error(`Akun dibuat, tetapi hak admin gagal disimpan: ${saved.error.message}`);
console.log(`Admin dibuat di ${SUPABASE_URL}\nEmail: ${email}\nKata sandi: ${password}\nSimpan sekarang; kata sandi ini tidak ditampilkan lagi.`);
