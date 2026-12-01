/**
 * WeboldaltMost jogi dokumentumok – adatlekérés az Astro oldalakhoz (build közben).
 *
 * A platform (Weboldalam → Jogi és GDPR, Pro csomag) összerakja az adatkezelési és a süti tájékoztatót abból,
 * ami a weboldalon ténylegesen működik, és minden változáskor újraépítteti az oldalt. A platform csak a
 * TARTALMAT adja (tiszta HTML: h2, h3, p, ul, table, a, code) – a kinézet a weboldal saját CSS-éből jön.
 *
 *   import { getLegalDocument } from '@weboldaltmost/astro-kit/legal';
 *   const doc = await getLegalDocument(WM_SITE, 'adatkezelesi');   // null, ha a funkció ki van kapcsolva
 *
 * Egyszerűbb a <LegalDocument> komponens: kikapcsolt funkciónál a belsejébe írt (saját) szöveget mutatja.
 *
 * Egy buildben egyszer kéri le (/api/v1/legal/{mérőkód}). Ha a platform nem érhető el, a build HIBÁVAL LEÁLL –
 * így a Cloudflare a régi, működő változatot hagyja kint, és nem kerül ki véletlenül a saját (régi) szöveg.
 */
import { WM } from './config';

export type LegalDocumentType = 'adatkezelesi' | 'suti';

export interface LegalDocumentData {
  type: LegalDocumentType;
  /** pl. "Adatkezelési tájékoztató" */
  title: string;
  /** pl. "adatkezelesi-tajekoztato" – az ajánlott oldalcím: /adatkezelesi-tajekoztato/ */
  slug: string;
  path: string;
  /** A dokumentum szövege tiszta HTML-ben (a cím nélkül – azt az oldal írja ki) */
  html: string;
  /** Hányadik változat (a panel Előzményeiben ugyanez a szám) */
  version: number;
  /** ISO 8601 – mikor tették közzé ezt a változatot */
  published_at: string | null;
}

export interface Legal {
  /** false: a funkció ki van kapcsolva – az oldal a saját szövegét mutassa */
  enabled: boolean;
  documents: Partial<Record<LegalDocumentType, LegalDocumentData>>;
}

const cache = new Map<string, Promise<Legal>>();

/** Az összes dokumentum egyben (egy buildben egyszer tölti le) */
export function getLegal(site: string, apiUrl: string = WM.apiUrl): Promise<Legal> {
  const key = `${apiUrl}|${site}`;
  if (!cache.has(key)) cache.set(key, load(site, apiUrl));
  return cache.get(key)!;
}

/** Egy dokumentum – null, ha a funkció ki van kapcsolva (vagy még nincs közzétéve) */
export async function getLegalDocument(site: string, type: LegalDocumentType, apiUrl: string = WM.apiUrl): Promise<LegalDocumentData | null> {
  const legal = await getLegal(site, apiUrl);

  return legal.enabled ? legal.documents[type] ?? null : null;
}

async function load(site: string, apiUrl: string): Promise<Legal> {
  const url = `${apiUrl.replace(/\/$/, '')}/api/v1/legal/${encodeURIComponent(site)}`;
  let lastError = '';

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const data = (await res.json()) as Partial<Legal>;
        return { enabled: Boolean(data.enabled), documents: data.documents ?? {} };
      }
      lastError = `HTTP ${res.status}`;
      if (res.status === 404) break;   // rossz mérőkód – nincs értelme újrapróbálni
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
  }

  throw new Error(`[WeboldaltMost jogi dokumentumok] Nem sikerült letölteni (${lastError}): ${url} – a build leáll, hogy ne kerüljön ki régi szöveg.`);
}