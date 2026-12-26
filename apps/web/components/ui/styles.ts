/** Gaya dasar kontrol. Tinggi minimal 44 px agar mudah disentuh. */
const control = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 text-base font-semibold";

export const button = {
  primary: `${control} bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-60`,
  outline: `${control} border border-input bg-background hover:bg-muted`,
};
export const field = "min-h-11 w-full rounded-md border border-input bg-background px-3 text-base";
export const link = "font-semibold text-primary underline underline-offset-4 hover:text-primary-hover";
export const page = "mx-auto w-full max-w-6xl px-4 sm:px-6";
export const pageTitle = "text-3xl font-extrabold tracking-tight text-balance sm:text-4xl";
export const sectionTitle = "text-xl font-bold";
