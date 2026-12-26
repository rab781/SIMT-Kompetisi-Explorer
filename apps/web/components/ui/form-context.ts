"use client";

import { createContext } from "react";

export type FormState = {
  /** Pesan per nama isian. */
  errors?: Record<string, string>;
  message?: string;
  /** Token Turnstile sudah diperiksa server, jadi tidak dapat dipakai lagi. */
  tokenUsed?: true;
  done?: { title: string; text: string };
};

export const FormContext = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });
