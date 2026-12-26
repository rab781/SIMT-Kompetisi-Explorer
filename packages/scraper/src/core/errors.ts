/** Sumber menolak akses (401, 403, atau CAPTCHA). Proses berhenti dan sumber ditandai `blocked`. */
export class BlockedError extends Error {}

/** Halaman ini tidak boleh atau tidak dapat dipakai, misalnya dilarang robots.txt atau 404. Halaman lain tetap diproses. */
export class PageError extends Error {}

/** Gangguan sementara yang tetap terjadi setelah dicoba ulang. */
export class UnavailableError extends Error {}
