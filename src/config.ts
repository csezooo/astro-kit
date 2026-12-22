/**
 * A platform közös értékei az Astro-oldalakhoz.
 * Ha valami változik (pl. a platform címe), itt kell átírni,
 * és a csomag frissítése után minden oldal megkapja.
 */
// Az Astro / Vite env változói (import.meta.env) – így a kit önmagában, az Astro típusai nélkül is hibátlan
declare global {
  interface ImportMetaEnv {
    readonly PUBLIC_WM_API_URL?: string;
  }
  interface ImportMeta {
    readonly env: ImportMetaEnv;
  }
}

export const WM = {
  /** A platform API címe. Felülírható oldalanként: PUBLIC_WM_API_URL env változó */
  apiUrl: import.meta.env?.PUBLIC_WM_API_URL ?? 'https://app.weboldaltmost.hu',
  brand: {
    name: 'WeboldaltMost',
    url: 'https://weboldaltmost.hu/',
    creditText: 'Építette és karbantartja:',
    color: '#FFE500',
  },
} as const;

export type FieldType =
  | 'text' | 'email' | 'tel' | 'textarea' | 'number' | 'date'
  | 'select' | 'radio' | 'checkboxes' | 'checkbox' | 'heading' | 'file';

export interface FormField {
  name: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string | null;
  /** Súgószöveg a mező alatt (a 'heading'-nél a magyarázó szöveg) */
  help?: string | null;
  width?: 'half' | 'full';
  options?: string[];
  /** Fájlfeltöltés mezőnél: elfogadott típusok, legfeljebb hány fájl, fájlonként max. méret (bájt) */
  file?: { accept?: string; extensions?: string[]; max_files?: number; max_bytes?: number };
}

export interface FormSchema {
  id: string;
  /** Ujjlenyomat: ha a panelen módosítják az űrlapot, megváltozik (ld. ContactForm élő frissítés) */
  version?: string;
  name: string;
  endpoint: string;
  fields: FormField[];
  submit_label: string;
  success_message: string;
  honeypot_field: string;
  timestamp_field: string;
  turnstile_site_key: string | null;
  /** A platform közös alapstílusa (wm-form.css, verzióval) */
  stylesheet?: string;
  /** Egyedi CSS a szuperadminból, már bekerítve: az ügyfél közös CSS-e és az űrlap saját CSS-e */
  styles?: { client?: string; form?: string };
  /** A felület szövegei (sending, error, validation, select, file_choose, file_hint …) */
  texts: { sending: string; error: string; validation: string; [key: string]: string };
}

/** Az űrlap mezőit build közben lekéri a platformról */
/** Az űrlap sémája build közben. `lang`: a felületi szövegek (Küldés…, hibák) nyelve – az oldal nyelve (hu / en) */
export async function fetchFormSchema(formId: string, apiUrl: string = WM.apiUrl, lang?: string): Promise<FormSchema | null> {
  try {
    const query = lang ? `?lang=${encodeURIComponent(lang)}` : '';
    const res = await fetch(`${apiUrl.replace(/\/$/, '')}/api/v1/forms/${formId}${query}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as FormSchema;
  } catch {
    return null;
  }
}
