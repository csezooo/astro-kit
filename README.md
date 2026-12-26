# @weboldaltmost/astro-kit

Közös komponensek minden WeboldaltMost Astro-oldalhoz: mérés, űrlap, időpontfoglalás, blog, jogi dokumentumok,
panel-előnézet és a készítői sáv. A komponensek a WeboldaltMost platformhoz (https://app.weboldaltmost.hu)
kapcsolódnak – a tartalmat a platform adja, a kinézetet a weboldal saját CSS-e.

**Tartalom**

1. [Telepítés és frissítés](#1-telepítés-és-frissítés)
2. [Az azonosítók – hol találod őket](#2-az-azonosítók--hol-találod-őket)
3. [Alap beépítés: a közös layout](#3-alap-beépítés-a-közös-layout)
4. [Látogatottság mérése, sütisáv, chat, popupok – `<Analytics>`](#4-látogatottság-mérése-sütisáv-chat-popupok--analytics)
5. [Űrlap – `<ContactForm>`](#5-űrlap--contactform)
6. [Időpontfoglalás – `<BookingWidget>`](#6-időpontfoglalás--bookingwidget)
7. [Jogi dokumentumok – `<LegalDocument>`](#7-jogi-dokumentumok--legaldocument)
8. [Blog](#8-blog)
9. [Panel-előnézet és megjegyzések – `<FeedbackBridge>`](#9-panel-előnézet-és-megjegyzések--feedbackbridge)
10. [Készítői sáv – `<CreditBar>`](#10-készítői-sáv--creditbar)
11. [Stílusváltozók – összefoglaló](#11-stílusváltozók--összefoglaló)
12. [Események (konverziómérés, saját kód)](#12-események-konverziómérés-saját-kód)
13. [Beállítások: platform címe, közös értékek](#13-beállítások-platform-címe-közös-értékek)
14. [Cloudflare Pages](#14-cloudflare-pages)
15. [Új kit-verzió kiadása](#15-új-kit-verzió-kiadása)

---

## 1. Telepítés és frissítés

A kit a nyilvános GitHub-repóból települ, mindig egy **konkrét verzióval** (taggel):

```bash
npm install github:csezooo/astro-kit#v0.6.18
```

A `package.json`-ba `"@weboldaltmost/astro-kit": "github:csezooo/astro-kit#v0.6.18"` kerül – az importokban
mindig a csomag nevét használd: `@weboldaltmost/astro-kit/…`.

**Frissítés** egy oldalon: ugyanez a parancs az új taggel, majd `npm run build` és ellenőrzés, végül commit + push
(a Cloudflare Pages újraépíti az oldalt). Az oldal kódjához általában nem kell nyúlni.

A kit magával hozza, ami kell neki (pl. a Poppins betűtípust a készítői sávhoz). Külön csomag csak a blognál kell:
`@astrojs/sitemap` (ld. [8. Blog](#8-blog)).

Követelmény: Astro 4 vagy újabb.

---

## 2. Az azonosítók – hol találod őket

| Mire kell | Neve a kódban | Hol találod |
| --- | --- | --- |
| Mérés, blog, jogi dokumentumok | **mérőkód** – `WM_SITE` / `site` | Admin → Weboldalak → az oldal → „Látogatottság mérése” (kész kóddal); a „Blog” résznél is látszik |
| Űrlap | **űrlap azonosító** – `formId` | Az űrlap szerkesztése (admin vagy ügyfélpanel) → „Beépítés a weboldalba” (kész kóddal) |
| Időpontfoglalás | **ügyfél azonosító** – `client` | Ügyfélpanel → Foglalások → Beállítások → „Beillesztés a weboldalba” (kész kóddal) |

Egyik sem titok (a weboldal forrásában is látszanak).

A mérőkódot oldalanként **egy helyen** tartsd, és onnan importáld mindenhova – a mintákban így szerepel:

```ts
// src/wm.config.ts
/** A weboldal azonosítója a WeboldaltMost platformon (a mérőkód) */
export const WM_SITE = 'abc123def456';
```

---

## 3. Alap beépítés: a közös layout

Minden oldalra ugyanaz a négy dolog kell, ezért a közös layoutba (pl. `src/layouts/Layout.astro`) tedd:

```astro
---
import Analytics from '@weboldaltmost/astro-kit/Analytics.astro';
import FeedbackBridge from '@weboldaltmost/astro-kit/FeedbackBridge.astro';
import CreditBar from '@weboldaltmost/astro-kit/CreditBar.astro';
import { WM_SITE } from '../wm.config';

interface Props {
  title: string;
  description?: string;
  /** A 404 oldalon: true */
  notFound?: boolean;
}

const { title, description, notFound = false } = Astro.props;
---

<html lang="hu">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    {description && <meta name="description" content={description} />}

    <!-- 1. Mérés (+ sütisáv, chat, popupok, ha a panelen be vannak kapcsolva) -->
    <Analytics site={WM_SITE} notFound={notFound} />

    <!-- A blog oldalai ide írják a SEO címkéiket -->
    <slot name="head" />
  </head>
  <body>
    <slot />

    <footer>
      <!-- … a saját láblécad … -->
      <a href="/adatkezelesi-tajekoztato/">Adatkezelési tájékoztató</a>
      <a href="/suti-tajekoztato/">Süti tájékoztató</a>
      <!-- 2. A sütisáv újranyitása (ha van GA / Pixel / GTM) -->
      <a href="#suti-beallitasok">Süti beállítások</a>
    </footer>

    <!-- 3. Készítői sáv – a lap legalja -->
    <CreditBar />

    <!-- 4. Panel-előnézet kapcsolat (látogatóknak semmit nem tölt be) -->
    <FeedbackBridge />
  </body>
</html>
```

A 404 oldal (`src/pages/404.astro`) a layoutot `notFound` értékkel hívja: `<Layout title="Az oldal nem található" notFound>`.

---

## 4. Látogatottság mérése, sütisáv, chat, popupok – `<Analytics>`

```astro
<Analytics site={WM_SITE} />            <!-- minden oldal <head> részébe (a layoutban) -->
<Analytics site={WM_SITE} notFound />   <!-- a 404 oldalon – így a hibás linkek is látszanak -->
```

| Prop | Típus | Leírás |
| --- | --- | --- |
| `site` | string, kötelező | a mérőkód |
| `notFound` | boolean | 404 oldal |
| `apiUrl` | string | a platform címe (alapból a configból) |

**Mit csinál:** betölti a platform mérőszkriptjét (`/js/wm-t.js`). Sütimentes: nem ír és nem olvas sütit,
nem gyűjt személyes adatot, ezért hozzájárulás nem kell hozzá. Ebből készülnek a panel Statisztikái
(oldalmegtekintések, telefon-/email-kattintások, űrlapok, foglalási lépések, görgetés, sebesség).

**Ugyanez a szkript tölti be magától** – külön beépítés nélkül –, amit az ügyfél a panelen bekapcsol:

| Funkció | Hol kapcsolható be | Megjegyzés |
| --- | --- | --- |
| Sütisáv + Google Analytics 4 / Meta Pixel / Google Tag Manager | Beállítások → Integrációk → Mérőkódok | a kódok csak hozzájárulás után indulnak |
| Chat buborék | Marketing → Chat buborék | az üzenet az Üzenetek közé kerül |
| Popupok | Marketing → Popupok (Pro) | |

Ezért az `<Analytics>` akkor is kell, ha a statisztika nem érdekes – nélküle a sütisáv, a chat és a popupok sem jelennek meg.

**Nem mér:** a panel előnézetében (iframe), helyi fejlesztéskor (`localhost`, `127.0.0.1`, `192.168.…`, `*.test`, `*.local`)
és automatizált böngészőben. Helyben tehát ne keress adatot a Statisztikákban – az élesítés után jelenik meg.

**Megnyitás saját gombról / linkről:**

| Mit | Link | Attribútum | JavaScript |
| --- | --- | --- | --- |
| Sütisáv (beállítások) | `<a href="#suti-beallitasok">` | `data-wm-consent` | `window.wmConsent.open()` |
| Chat ablak | `<a href="#chat">` | `data-wm-chat` | `window.wmChat.open()` |
| Egy popup (12 = azonosító) | `<a href="#popup-12">` | `data-wm-popup="12"` | `window.wmPopup.open(12)` |

A kinézetük változói: [11. Stílusváltozók](#11-stílusváltozók--összefoglaló).

---

## 5. Űrlap – `<ContactForm>`

```astro
---
import ContactForm from '@weboldaltmost/astro-kit/ContactForm.astro';
---

<ContactForm formId="01jxxxxxxxxxxxxxxxxxxxxxxx" />
```

| Prop | Típus | Leírás |
| --- | --- | --- |
| `formId` | string, kötelező | az űrlap azonosítója |
| `submitLabel` | string | a gomb felirata (különben a panelen megadott) |
| `unstyled` | boolean | a platform alapstílusának (`wm-form.css`) kikapcsolása |
| `lang` | string | a felületi szövegek és hibaüzenetek nyelve (`hu` / `en`); alapból az oldal nyelve (Astro i18n), különben magyar |
| `class` | string | saját osztály a külső dobozra (`data-wm-form-host`) |
| `apiUrl` | string | a platform címe |

**Hogyan működik**

- A mezőket **build közben** kéri le a platformról, és sima HTML-ként rajzolja ki (gyors, nem ugrál).
- **Élő frissítés:** oldalbetöltéskor megnézi, módosították-e azóta az űrlapot a panelen. Ha igen, a friss változatot
  tölti be a platform szkriptjével – újraépítés nélkül, kb. 1 percen belül. Ha a látogató már elkezdte kitölteni,
  nem cseréli ki alóla.
- Ha build közben a platform nem érhető el, eleve a szkriptes változat töltődik be (az oldal ettől nem hal meg).
- Spamvédelem: rejtett csapdamező + időmérés, és Cloudflare Turnstile, ha a platformon be van állítva – nincs vele teendő.
  A küldés megvárja a Turnstile igazolását („Ellenőrzés…”, legfeljebb pár másodperc); ha nem jön meg, szól, hogy a
  látogató pipálja be a mezőt. Ha a platform szerint az ellenőrzés nem sikerült, a látogató üzenetet kap, és újraküldheti
  (nem vész el csendben). Mezőhiba után az igazolás megmarad, így a javított űrlap azonnal újraküldhető.
- A hibaüzenetek a látogató nyelvén jönnek (a `<html lang>` alapján).
- Küldés után a köszönő szöveg jelenik meg az űrlap helyén, vagy átirányít, ha a panelen köszönőoldal van megadva.
- Mezőtípusok: szöveg, email, telefon, szám, dátum, hosszú szöveg, legördülő, egy- és többválasztós, jelölőnégyzet,
  fájlfeltöltés, szakaszcím; súgószöveg; fél szélességű mezők.

**Lépéses és feltételes űrlap.** Ha a panelen az űrlap **Lépésekre bontva** készül (vagy van benne feltételes kérdés,
választókártya, „legalább / legfeljebb ennyi” jelölés vagy kizárólagos válasz), a komponens nem statikus HTML-t
rajzol, hanem a platform szkriptjét tölti be ugyanabba a dobozba (`data-wm-form-host`, a `class` prop is ide kerül).
Ez kezeli a lépéseket, a haladásjelzőt, a Vissza gombot (a válaszok megmaradnak), az ugrásokat és a lezáró képernyőket,
mobilon is. Az oldalon nincs vele teendő, a panelen átállított űrlap a következő buildnél (addig az élő frissítéssel)
lépésessé válik. Ilyenkor a `submitLabel` és az `unstyled` prop nem érvényes – a gomb felirata és a megjelenés a
panelről jön. A „félbehagyott kitöltések” statisztikához a szkript lépésenként névtelen jelzést küld a platformnak
(süti és azonosító nélkül; a panelen kikapcsolható).

A lépéses módhoz tartozó osztályok (szabad CSS-hez): `.wm-stepped` (az űrlap), `.wm-step`, `.wm-step-title`,
`.wm-step-intro`, `.wm-progress` (`.is-bar` / `.is-numbered`), `.wm-step-nav`, `.wm-back`, `.wm-summary`,
`.wm-cards` (választókártyák).

**Fájlfeltöltés mező.** Ha a panelen az űrlapba fájlfeltöltés mező kerül (képek, PDF, Word/Excel; fájlonként
max. 10 MB, legfeljebb 5 fájl), a komponens magától kirajzolja: kiválasztás vagy behúzás, a fájlok listája
eltávolítás gombbal, a típust és a méretet már a böngésző is ellenőrzi. A küldés ilyenkor `multipart/form-data`.
A fájlok a platform privát tárhelyére kerülnek (12 hónapig), az értesítő emailben csak link van – az oldalon nincs vele teendő.

**Kinézet – a platformról, nem az oldal CSS-éből.** Az űrlap ugyanazt az alapstílust kapja, mint a WordPress-es
beágyazás (`wm-form.css` a platformról), és az egyedi megjelenést a szuperadminban kell beírni:

| Hol | Mire hat |
| --- | --- |
| Admin → Ügyfél → **Megjelenés (CSS)** | az ügyfél minden elemére: űrlapok, foglaló, chat, popupok |
| Admin → Űrlapok → **Egyedi megjelenés (CSS)** | csak arra az egy űrlapra (az ügyfél Megjelenése fölött) |

A komponens a build közben lekért CSS-t az űrlap elé teszi, élő frissítéskor a platform szkriptje ugyanazt tölti be –
a weboldal kódjában tehát **semmit nem kell írni**, és CSS-módosításhoz nem kell újraépíteni az oldalt (a build
utáni módosítást az élő frissítés hozza, kb. 1–5 perc alatt).

Mindkét mezőben „Kiinduló sablon” gomb tölti be az összes változót magyarázattal, és „Előnézet” gomb mutatja a
mentett állapotot. Példa (Admin → Ügyfél → Megjelenés):

```css
:root {                         /* mindenre: űrlap, foglaló, chat, popup */
  --wm-accent: #0f766e;
  --wm-accent-hover: #115e59;
  --wm-font: 'Poppins', sans-serif;
  --wm-radius: 4px;
}
.wm-form {                      /* csak az űrlapokra */
  --wm-input-bg: #f8fafc;
  --wm-button-transform: uppercase;
  --wm-form-max-width: none;
}
.wm-button { letter-spacing: .04em; }   /* szabad CSS is írható az osztályokra */
```

Az osztályok (szabad CSS-hez):

| Osztály | Mi az |
| --- | --- |
| `[data-wm-form-host]` | a külső doboz (a `class` prop ide kerül) |
| `.wm-form` | maga az űrlap (alapból kétoszlopos rács, max. 640px) |
| `.wm-field`, `.wm-half` | egy mező, fél szélességű mező |
| `.wm-label`, `.wm-legend`, `.wm-required` | mezőnév, választós csoport neve, a kötelező csillag |
| `.wm-input` (+ `.wm-textarea`, `.wm-select`) | minden beviteli mező |
| `.wm-choices`, `.wm-check` | választós csoport (`fieldset`), egy jelölőnégyzet / rádió sora |
| `.wm-file`, `.wm-file-drop`, `.wm-file-list`, `.wm-file-item`, `.wm-file-remove` | fájlfeltöltés mező részei |
| `.wm-heading` | szakaszcím (`strong` + `p`) |
| `.wm-help` | súgószöveg a mező alatt |
| `.wm-error`, `.wm-invalid` | hibaüzenet a mező alatt, hibás mező |
| `.wm-button` | a küldés gomb |
| `.wm-message`, `.wm-message.wm-fail` | sikeres küldés üzenete, hibaüzenet |

Ha mégis az oldal CSS-éből írnál rá valamit: a platform CSS-e `:root:root:root` előtaggal erősebb a szokásos
szabályoknál, ezért ez csak arra jó, amit a szuperadminban nem állítottál be. `unstyled` prop-pal az alapstílus
(`wm-form.css`) elmarad – a szuperadmin CSS-e ekkor is betöltődik.

---

## 6. Időpontfoglalás – `<BookingWidget>`

```astro
---
import BookingWidget from '@weboldaltmost/astro-kit/BookingWidget.astro';
---

<BookingWidget client="kovacs-festes" />
<!-- előre kiválasztott szolgáltatással: -->
<BookingWidget client="kovacs-festes" service="helyszini-felmeres" />
```

| Prop | Típus | Leírás |
| --- | --- | --- |
| `client` | string, kötelező | az ügyfél azonosítója |
| `service` | string | előre kiválasztott szolgáltatás azonosítója (a szolgáltatás címéből) |
| `location` | number | előre kiválasztott helyszín azonosítója (Foglalások → Helyszínek, pl. egy szalon saját oldalán) |
| `lang` | `'hu'` \| `'en'` | nyelv; különben az ügyfél beállítása |
| `unstyled` | boolean | a platform stíluslapja nem töltődik be (teljesen saját CSS) |
| `class` | string | saját osztály a tárolóra |
| `apiUrl` | string | a platform címe |

**Több helyszín:** ha az ügyfél a panelen (Foglalások → **Helyszínek**) legalább két helyszínt vesz fel, és bekapcsolja a
helyszínválasztást, a widget magától egy plusz első lépéssel indul („Hol szeretnél foglalni?”) – az oldalon nincs
teendő. A `location` prop csak akkor kell, ha egy oldalon (pl. az egyik szalon saját aloldalán) előre ki akarod
választani a helyszínt.

**Hogyan működik:** a widget a platformról töltődik be (JS + CSS), és a szabad időpontokat élőben kéri le – ezért
nem build közben készül, és egy javítás minden oldalon azonnal megjelenik, újraépítés nélkül. Szolgáltatások,
nyitvatartás, szabályok, online fizetés: az ügyfél a panelen állítja (Foglalások).

**Kinézet** – elsősorban a szuperadminban: Admin → Ügyfél → **Megjelenés (CSS)** (a `--wm-*` közös változók és a
`--wm-booking-*` változók a foglalóra is hatnak; a widget magától betölti, az oldalon nincs teendő). A régi mód is
működik – az oldal CSS-ében, a `.wmb-root` elemen:

```css
.wmb-root {
  --bk-accent: #c2410c;
  --bk-font: 'Poppins', sans-serif;
  --bk-radius: 0;
}
```

| Változó | Alapérték | Mire hat |
| --- | --- | --- |
| `--bk-font` | `inherit` | betűtípus |
| `--bk-accent` | `#c2410c` | kiemelőszín: gombok, kiválasztott elemek |
| `--bk-accent-hover` | `#a5350a` | gomb rámutatáskor |
| `--bk-accent-soft` | `#fbeee8` | halvány kiemelés (kiválasztott nap háttere) |
| `--bk-accent-text` | `#ffffff` | szöveg a kiemelőszínen |
| `--bk-ink` | `#0f1f3a` | fő szövegszín |
| `--bk-muted` | `#64748b` | halvány szöveg |
| `--bk-border` | `#d8dde5` | keretek |
| `--bk-surface` | `#ffffff` | kártyák háttere |
| `--bk-soft` | `#f4f5f7` | halvány háttér |
| `--bk-dark` | `#0f1f3a` | sötét elemek (aktuális lépés, összegzés) |
| `--bk-dark-text` | `#ffffff` | szöveg a sötét elemeken |
| `--bk-error` | `#b91c1c` | hibaüzenetek |
| `--bk-radius` | `6px` | lekerekítés |
| `--bk-radius-lg` | `--bk-radius × 1,5` | a kártyák lekerekítése |

---

## 7. Jogi dokumentumok – `<LegalDocument>`

Pro csomagban az ügyfél a panelen bekapcsolhatja: **Weboldalam → Jogi és GDPR**. A platform összerakja az
**adatkezelési** és a **süti tájékoztatót** abból, ami az oldalon ténylegesen működik (űrlapok, foglalás,
mérőkódok, popupok …), és minden változáskor újraépítteti az oldalt. Az ÁSZF-et és az impresszumot a platform
nem kezeli – azok maradnak a saját szövegeid.

**Lépések**

1. Admin → Weboldalak → az oldal: legyen kitöltve a **Cloudflare Pages projekt neve** (az újraépítéshez).
2. A két jogi oldalt hozd létre (vagy alakítsd át) így – a **saját szöveget a komponens belsejébe** tedd: ez látszik,
   ha a funkció ki van kapcsolva.

```astro
---
// src/pages/adatkezelesi-tajekoztato.astro
import Layout from '../layouts/Layout.astro';
import LegalDocument from '@weboldaltmost/astro-kit/LegalDocument.astro';
import { WM_SITE } from '../wm.config';
---

<Layout title="Adatkezelési tájékoztató">
  <h1>Adatkezelési tájékoztató</h1>
  <LegalDocument site={WM_SITE} type="adatkezelesi">
    <!-- a saját, kézzel feltöltött szöveg -->
  </LegalDocument>
</Layout>
```

3. Ugyanígy a süti tájékoztató: `src/pages/suti-tajekoztato.astro`, `type="suti"`.
4. A láblécbe tedd ki mindkét linket, és a `Süti beállítások` linket (ld. [3.](#3-alap-beépítés-a-közös-layout)).

Ajánlott címek: `/adatkezelesi-tajekoztato/` és `/suti-tajekoztato/` (a platform ellenőrzője ezeket keresi a weboldalon).

| Prop | Típus | Leírás |
| --- | --- | --- |
| `site` | string, kötelező | a mérőkód |
| `type` | `'adatkezelesi'` \| `'suti'`, kötelező | melyik dokumentum |
| `class` | string | saját osztály a `.wm-legal` dobozra |

A cím (`h1`) nem része a dokumentumnak – azt az oldalad írja ki.

**Közvetlen lekérés** (ha saját elrendezést építesz):

```ts
import { getLegalDocument, getLegal } from '@weboldaltmost/astro-kit/legal';

const doc = await getLegalDocument(WM_SITE, 'adatkezelesi');
// null, ha a funkció ki van kapcsolva; különben { type, title, slug, path, html, version, published_at }
```

**Kinézet** – nincs változója; a tartalom egy `<div class="wm-legal">` tiszta HTML-lel: `h2`, `h3`, `p`, `ul`, `li`, `a`,
`strong`, `code` (sütinevek) és `table` (`thead` / `tbody`). A kulcs–érték táblázatoknak (pl. „Cél | …”) üres a
fejlécük – ezt érdemes elrejteni:

```css
.wm-legal h2 { margin: 2em 0 .6em; }
.wm-legal table { width: 100%; border-collapse: collapse; margin: 0 0 1.5em; }
.wm-legal th, .wm-legal td { padding: .5rem .75rem; border: 1px solid #e4e4e7; text-align: left; vertical-align: top; }
.wm-legal thead tr:has(th:empty) { display: none; }
.wm-legal code { font-size: .9em; }
```

**Ha a platform nem érhető el** build közben, a build szándékosan **hibával leáll** – így a Cloudflare a régi,
működő változatot hagyja kint, és nem kerül ki véletlenül elavult szöveg. Ilyenkor elég később újraindítani a buildet.

---

## 8. Blog

Az ügyfél a panelen írja a cikkeket (Marketing → Blog); közzétételkor a platform újraépítteti a weboldalt.
A platform csak a **tartalmat** adja (szöveg, képek, kategóriák, SEO adatok, schema) – a sablonokat és a stílust
te írod, ezért a blog pontosan a weboldal kinézetét kapja.

### Lépések

**1. Platform (admin):** Admin → Weboldalak → az oldal:

- „Kód és hosztolás”: **Cloudflare Pages projekt neve** (a szerveren a `CLOUDFLARE_API_TOKEN`-nek „Pages: Edit” jog kell);
- „Blog”: **Blog a weboldalon** bekapcsolva; **Perjel a blogcímek végén** – kapcsold ki, ha az oldal perjel nélkül
  szolgál ki (`trailingSlash: 'never'`, `build.format: 'file'`).

**2. Csomag:**

```bash
npm install @astrojs/sitemap
```

**3. `astro.config.mjs`:**

```js
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { wmBlog, blogSitemap } from '@weboldaltmost/astro-kit/integration';
import { WM_SITE } from './src/wm.config';

export default defineConfig({
  site: 'https://kovacsfestes.hu',   // kötelező: ebből lesznek a teljes címek
  integrations: [
    // a cikkek dátuma a sitemapben; az előnézet és a „Ne jelenjen meg a Google-ben” cikkek kimaradnak
    sitemap(await blogSitemap(WM_SITE)),
    // _redirects, wm-indexnow.txt, blog/{cikk}.md, blog/rss.xml, llms.txt, llms-full.txt
    wmBlog({ site: WM_SITE }),
  ],
});
```

Ha már van sitemap beállításod (pl. szűrő), add át neki: `sitemap(await blogSitemap(WM_SITE, { filter: (page) => !page.includes('/koszonjuk') }))`.

**4. Layout:** a közös layoutodban legyen `<slot name="head" />` a `</head>` előtt (ld. [3.](#3-alap-beépítés-a-közös-layout)) –
ide írja a blog a SEO címkéit.

**5. Oldalak és sablonok:** másold át a kit `examples/blog/src` mappájából, és igazítsd a weboldalhoz:

| Fájl | Mi az |
| --- | --- |
| `src/pages/blog/index.astro` | a blog főoldala (`/blog/`) – cikklista, kategóriák |
| `src/pages/blog/[slug].astro` | egy cikk oldala (`/blog/{cikk}/`) + kapcsolódó cikkek |
| `src/pages/blog/kategoria/[slug].astro` | kategóriaoldal (csak ha az ügyfél bekapcsolta a „Saját oldal”-t) |
| `src/pages/blog/elonezet.astro` | előnézet a panel „Előnézet a weboldalon” gombjához (noindex) |
| `src/components/BlogArticle.astro` | a cikk megjelenése – a cikkoldal és az előnézet is ezt használja |
| `src/components/BlogCard.astro` | egy cikk kártyája a listában |

A mintákban a `Layout` importot cseréld a saját layoutodra. A sablonok a te kódod – szabadon átírhatod őket.

**6. Stílus:** az alap stílus a cikk szövegéhez (nem kötelező): `import '@weboldaltmost/astro-kit/blog.css';` –
a változókat ld. lent. A listát és a cikk keretét (`.blog`, `.blog-card`, `.blog-article` a mintákban) te formázod.

**7. Ellenőrzés:** `npm run build` – a végén a log kiírja: „Blog (/blog/): N cikk, M átirányítás.” Utána commit + push.

### Komponensek

**`<BlogSeo>`** – a `<head>`-be (`slot="head"`): title, leírás, canonical, Open Graph, `article:*` címkék,
`noindex` (ha az ügyfél kérte), RSS link és schema.org JSON-LD.

```astro
<BlogSeo slot="head" post={post} meta={false} />                    <!-- cikk -->
<BlogSeo slot="head" category={category} blog={blog} meta={false} /> <!-- kategória -->
<BlogSeo slot="head" blog={blog} meta={false} />                     <!-- blog főoldal -->
```

| Prop | Leírás |
| --- | --- |
| `post` / `category` / `blog` | melyik oldal |
| `meta` | `false`: a title-t, leírást, canonicalt, og címkéket a layoutod írja – ilyenkor csak a cikk-specifikus címkék és a JSON-LD kerül ki. Ha a layoutod nem ír canonicalt és og címkéket, hagyd el (`true`). |
| `organizationId` | a weboldal Organization / LocalBusiness schemájának `@id`-ja, ha nem `https://{domain}/#organization` |
| `siteName` | `og:site_name` (alapból a cég neve) |

**`<BlogContent post={post} class="…" />`** – a cikk szövege egy `<div class="wm-prose">`-ban (címsorok, bekezdések,
listák, idézet, táblázat, képek, gomb, galéria, videó, GYIK). A videó csak egy képpel töltődik be, a lejátszó
kattintásra jön (gyors oldal, YouTube-nál sütimentes lejátszó).

**`<BlogPreview site={WM_SITE} />`** – csak az `elonezet.astro` oldalra. A böngészőben letölti a szerkesztés alatti
cikket, és beírja azokba az elemekbe, amelyeken `data-wm-blog="…"` jelölés van. A cikk-sablonodban (`BlogArticle`)
ezeket tedd az elemekre:

| `data-wm-blog` | Elem |
| --- | --- |
| `title` | a cím (`h1`) |
| `html` | a cikk szövege (a `<BlogContent>` magától viszi) |
| `description` | összefoglaló |
| `category` | kategória neve |
| `date` | megjelenés dátuma |
| `reading` | olvasási idő |
| `author` | szerző |
| `tags` | címkék |
| `cover` | a borítókép (`img`) |

### Adatlekérő függvények (`@weboldaltmost/astro-kit/blog`)

| Függvény | Mit ad |
| --- | --- |
| `getBlog(WM_SITE)` | az egész blog: `site`, `blog` (cím, leírás, rss), `categories`, `tags`, `posts` … |
| `getPosts(WM_SITE, { category?, tag?, limit?, exclude? })` | megjelent cikkek, a legújabb elöl (pl. „legfrissebb 3 cikk” a főoldalra) |
| `getPost(WM_SITE, slug)` | egy cikk |
| `relatedPosts(WM_SITE, post, 3)` | kapcsolódó cikkek (azonos kategória, aztán a legfrissebbek) |
| `getCategories(WM_SITE, { all? })` | kategóriák (alapból csak a saját oldalas, nem üres) |
| `postPaths(WM_SITE)` | a `[slug].astro` `getStaticPaths`-ához |
| `categoryPaths(WM_SITE)` | a `kategoria/[slug].astro` `getStaticPaths`-ához |
| `formatDate(iso)` | „2026. november 3.” |
| `PREVIEW_POST` | mintacikk az előnézeti oldalhoz |

Egy cikk (`BlogPost`) mezői: `slug`, `path`, `url`, `title`, `seo_title`, `description`, `category`, `tags`, `author`,
`cover` (`url`, `width`, `height`, `alt`), `html`, `toc` (alcímek tartalomjegyzékhez), `word_count`, `reading_minutes`,
`faq`, `noindex`, `published_at`, `updated_at`, `schema`, `markdown`.

Friss cikkek pl. a főoldalon:

```astro
---
import { getPosts, formatDate } from '@weboldaltmost/astro-kit/blog';
import { WM_SITE } from '../wm.config';
const latest = await getPosts(WM_SITE, { limit: 3 });
---
{latest.map((post) => <a href={post.path}>{post.title} – {formatDate(post.published_at)}</a>)}
```

### Mit tesz ki a build végén (`wmBlog`)

| Fájl | Mi az |
| --- | --- |
| `_redirects` | a megváltozott cikkcímek 301-es átirányításai (a meglévő `_redirects` tartalmad megmarad) |
| `wm-indexnow.txt` | IndexNow kulcs – a platform szól a keresőknek az új cikkekről |
| `blog/{cikk}.md` | minden cikk Markdownban (MI-keresőknek) |
| `blog/rss.xml` | RSS hírcsatorna |
| `llms.txt`, `llms-full.txt` | a „Blog” rész hozzáírva (ha nincs ilyen fájl, létrehoz egy egyszerűt) |

Kikapcsolható: `wmBlog({ site: WM_SITE, llms: false, markdown: false, rss: false })`.

### Második blog ugyanazon a weboldalon (pl. súgó: `/sugo/`)

Egy weboldalon több blog is lehet – mindegyiknek saját mérőkódja van, és a platform adja az útvonalát
(`/blog/`, `/sugo/` …). A WeboldaltMost súgója így készül: **Admin → Súgó** (szuperadmin), a cikkek a
weboldaltmost.hu/sugo/ alatt jelennek meg.

**1. Platform:** Admin → Súgó → „Súgó beállítása”: a weboldal címe, a Cloudflare Pages projekt (ugyanaz, mint a fő
oldalé), az útvonal (`sugo`). Mentés után az oldal tetején látod a súgó mérőkódját.

**2. `src/wm.config.ts`:**

```ts
export const WM_SITE = 'abc123def456';   // a blog (és a mérés) mérőkódja
export const SUGO_SITE = 'xyz789uvw012'; // Admin → Súgó: a súgó mérőkódja
```

**3. `astro.config.mjs`** – két `wmBlog`, a sitemapnek egy lista:

```js
import { WM_SITE, SUGO_SITE } from './src/wm.config';

integrations: [
  sitemap(await blogSitemap([WM_SITE, SUGO_SITE])),
  wmBlog({ site: WM_SITE }),    // /blog/ …
  wmBlog({ site: SUGO_SITE }),  // /sugo/{cikk}.md, /sugo/rss.xml, „Súgó” rész az llms.txt-ben
],
```

A `_redirects` és az `llms.txt` részei blogonként külön jelölők között vannak (`wm-blog`, `wm-blog-sugo`), így nem
írják felül egymást.

**4. Oldalak:** másold a blog oldalait a `src/pages/sugo/` mappába, és mindenhol a `SUGO_SITE`-ot add át:

| Fájl | Mi az |
| --- | --- |
| `src/pages/sugo/index.astro` | `getPosts(SUGO_SITE)`, `getBlog(SUGO_SITE)` – a súgó főoldala, kategóriák szerint |
| `src/pages/sugo/[slug].astro` | `getStaticPaths = () => postPaths(SUGO_SITE)` |
| `src/pages/sugo/kategoria/[slug].astro` | `getStaticPaths = () => categoryPaths(SUGO_SITE)` |
| `src/pages/sugo/elonezet.astro` | `<BlogPreview site={SUGO_SITE} />` |

A linkekhez mindig a `post.path` / `post.url` mezőt használd (ne írd be kézzel a `/blog/`-ot) – így a súgó cikkei
a `/sugo/` alatt jelennek meg.

**5. Mérés:** a súgó oldalai a fő oldal layoutját használják, ezért a látogatás a fő oldal (`WM_SITE`) statisztikájába
kerül – az Admin → Súgó olvasottsági számai ezért üresek maradnak.

### A blog stílusváltozói (`blog.css`)

```css
.wm-prose {
  --wm-blog-accent: #c2410c;
  --wm-blog-heading-font: 'Poppins', sans-serif;
}
```

| Változó | Alapérték | Mire hat |
| --- | --- | --- |
| `--wm-blog-accent` | `#c2410c` | linkek, idézet csíkja, gomb |
| `--wm-blog-accent-soft` | `#fff7f2` | a gomb blokk háttere |
| `--wm-blog-text` | `inherit` | szövegszín |
| `--wm-blog-muted` | `#6b7280` | halvány szöveg (képaláírás, gomb blokk szövege) |
| `--wm-blog-border` | `#e5e7eb` | vonalak, keretek, táblázat |
| `--wm-blog-heading-font` | `inherit` | a címsorok betűtípusa |
| `--wm-blog-radius` | `0` | képek, gomb, videó lekerekítése |

A blokkok osztályai: `.wm-table`, `.wm-cta` (`.wm-cta-title`, `.wm-cta-text`, `.wm-cta-button`), `.wm-gallery`
(`.wm-gallery-grid`, `figcaption`), `.wm-video` (`.wm-video-link`, `.wm-video-play`, `.wm-video-frame`),
`.wm-faq` (`.wm-faq-item`, `summary`, `.wm-faq-answer`).

**Ha a platform nem érhető el** build közben, a build szándékosan **hibával leáll** (nem kerül ki üres blog).

---

## 9. Panel-előnézet és megjegyzések – `<FeedbackBridge>`

```astro
<FeedbackBridge />   <!-- a közös layout <body>-jának végére -->
```

A panel „Megjegyzés mód”-jához kell: az ügyfél az előnézetben rámutathat egy elemre, és megjegyzést írhat hozzá.
A látogatóknak semmit nem tölt be – a szkript csak akkor töltődik le, ha az oldal a panel előnézetében (iframe-ben) nyílik meg.
Nincs propja.

---

## 10. Készítői sáv – `<CreditBar>`

```astro
<CreditBar />   <!-- a közös layout legaljára -->
```

Fekete sáv: „Építette és karbantartja: **WeboldaltMost**” – Poppins 10px (szöveg 300, link 500), sárga link.

- A betűtípus **helyben** töltődik be (`@fontsource/poppins`, a kit magával hozza) – nincs Google Fonts hívás, így
  nem kell rá süti-hozzájárulás.
- A stílus globális és `!important`-os, hogy az oldal saját CSS-e (betűméret, linkszín) ne írja felül.
- Szöveg, link, alapszín: `src/config.ts` (`WM.brand`) – a kitben, minden oldalra egyszerre.

| Változó | Alapérték | Mire hat |
| --- | --- | --- |
| `--wm-credit-color` | `WM.brand.color` (`#FFE500`) | a link színe és a fókuszkeret – egy oldalon felülírható |

```css
:root { --wm-credit-color: #f2e82c; }
```

Osztályok: `.wm-credit`, `.wm-credit__text`, `.wm-credit__link`.

---

## 11. Stílusváltozók – összefoglaló

**Ajánlott:** az ügyfél megjelenését a szuperadminban állítsd be (Admin → Ügyfél → Megjelenés (CSS)) – az űrlapokra,
a foglalóra, a chatre és a popupokra is hat, WordPress és Astro oldalon egyformán, újraépítés nélkül. Ott a közös
`--wm-accent`, `--wm-font`, `--wm-radius` … változók egyszerre minden elemre hatnak.

Az alábbi változókat az oldal **globális CSS-ébe** is írhatod (pl. `src/styles/global.css`). A platform widgetjeinek
alapértékei nulla erősségűek (`:where()`), így a saját stílusod erősebb – kivéve a szuperadmin CSS-ét, az a legerősebb.

| Funkció | Hova írd | Változók |
| --- | --- | --- |
| Foglaló widget | `.wmb-root` | `--bk-font`, `--bk-accent`, `--bk-accent-hover`, `--bk-accent-soft`, `--bk-accent-text`, `--bk-ink`, `--bk-muted`, `--bk-border`, `--bk-surface`, `--bk-soft`, `--bk-dark`, `--bk-dark-text`, `--bk-error`, `--bk-radius`, `--bk-radius-lg` |
| Sütisáv | `.wm-cc` | `--wm-cc-bg`, `--wm-cc-text`, `--wm-cc-muted`, `--wm-cc-border`, `--wm-cc-accent`, `--wm-cc-accent-text`, `--wm-cc-radius`, `--wm-cc-font`, `--wm-cc-width`, `--wm-cc-offset`, `--wm-cc-shadow` |
| Chat buborék | `.wm-chat` | `--wm-chat-accent`, `--wm-chat-accent-text`, `--wm-chat-bg`, `--wm-chat-text`, `--wm-chat-muted`, `--wm-chat-border`, `--wm-chat-soft`, `--wm-chat-radius`, `--wm-chat-font`, `--wm-chat-width`, `--wm-chat-offset`, `--wm-chat-shadow` |
| Popupok | `.wm-pop` | `--wm-pop-accent`, `--wm-pop-accent-text`, `--wm-pop-bg`, `--wm-pop-text`, `--wm-pop-muted`, `--wm-pop-border`, `--wm-pop-soft`, `--wm-pop-radius`, `--wm-pop-font`, `--wm-pop-overlay`, `--wm-pop-shadow`, `--wm-pop-offset`, `--wm-pop-width` |
| Blog szövege | `.wm-prose` | `--wm-blog-accent`, `--wm-blog-accent-soft`, `--wm-blog-text`, `--wm-blog-muted`, `--wm-blog-border`, `--wm-blog-heading-font`, `--wm-blog-radius` |
| Készítői sáv | `:root` vagy bármely szülő | `--wm-credit-color` |
| Űrlap | Admin → Ügyfél → Megjelenés (CSS) / Admin → Űrlapok → Egyedi megjelenés | `--wm-*` (közös), `--wm-input-*`, `--wm-button-*`, `--wm-form-*` … – a teljes lista a „Kiinduló sablon” gombbal (ld. [5.](#5-űrlap--contactform)) |
| Jogi dokumentum | – | nincs változó, a `.wm-legal` tartalmára írj stílust (ld. [7.](#7-jogi-dokumentumok--legaldocument)) |

**Alapértékek** (sütisáv / chat / popup):

| | Sütisáv `--wm-cc-*` | Chat `--wm-chat-*` | Popup `--wm-pop-*` |
| --- | --- | --- | --- |
| `accent` | `#18181b` | `#18181b` | `#18181b` |
| `accent-text` | `#fff` | `#fff` | `#fff` |
| `bg` | `#fff` | `#fff` | `#fff` |
| `text` | `#18181b` | `#18181b` | `#18181b` |
| `muted` | `#52525b` | `#52525b` | `#52525b` |
| `border` | `#e4e4e7` | `#e4e4e7` | `#e4e4e7` |
| `soft` | – | `#f4f4f5` | `#f4f4f5` |
| `radius` | `12px` | `16px` | `16px` |
| `font` | `inherit` | `inherit` | `inherit` |
| `width` | `420px` | `360px` | `460px` (kicsi 360, nagy 620; sarokból becsúszó 360) |
| `offset` | `16px` | `20px` | `20px` |
| `shadow` | `0 10px 30px rgba(0,0,0,.15)` | `0 12px 40px rgba(0,0,0,.18)` | `0 20px 60px rgba(0,0,0,.25)` |
| `overlay` | – | – | `rgba(9,9,11,.55)` |

**Egy weboldal arculatához igazítva** (példa – szögletes, sárga kiemelés, Montserrat):

```css
.wmb-root { --bk-accent: #f2e82c; --bk-accent-hover: #e0d61f; --bk-accent-text: #000; --bk-font: 'Montserrat', sans-serif; --bk-radius: 0; }
.wm-cc    { --wm-cc-accent: #000; --wm-cc-radius: 0; --wm-cc-font: 'Montserrat', sans-serif; }
.wm-chat  { --wm-chat-accent: #000; --wm-chat-radius: 0; --wm-chat-font: 'Montserrat', sans-serif; }
.wm-pop   { --wm-pop-accent: #000; --wm-pop-radius: 0; --wm-pop-font: 'Montserrat', sans-serif; }
.wm-prose { --wm-blog-accent: #000; --wm-blog-heading-font: 'Montserrat', sans-serif; }
```

**Elhelyezés:**

- Sütisáv jobbra: `.wm-cc { left: auto; right: var(--wm-cc-offset); }`
- Sütisáv teljes szélességben alul: `.wm-cc { left: 0; right: 0; bottom: 0; max-width: none; border-radius: 0; }`
- Chat balra: a panelen választható, vagy `.wm-chat { left: var(--wm-chat-offset); right: auto; }`

**Részek osztályai** (finomhangoláshoz):

- Sütisáv: `.wm-cc-title`, `.wm-cc-text`, `.wm-cc-btn`, `.wm-cc-btn.is-primary`, `.wm-cc-prefs`
- Chat: `.wm-chat-launcher`, `.wm-chat-label`, `.wm-chat-panel`, `.wm-chat-head`, `.wm-chat-msg` (`.is-me`), `.wm-chat-form`, `.wm-chat-input`, `.wm-chat-send`
- Popup: `.wm-pop` (`.wm-pop--modal` / `--slide` / `--bar` / `--fullscreen`, `.is-small` / `.is-medium` / `.is-large`, `.is-sheet`), `.wm-pop-overlay`, `.wm-pop-box`, `.wm-pop-close`, `.wm-pop-image`, `.wm-pop-body`, `.wm-pop-title`, `.wm-pop-text`, `.wm-pop-coupon`, `.wm-pop-code`, `.wm-pop-copy`, `.wm-pop-form`, `.wm-pop-input`, `.wm-pop-check`, `.wm-pop-button`, `.wm-pop-dismiss`, `.wm-pop-success`, `.wm-pop-error`

---

## 12. Események (konverziómérés, saját kód)

A komponensek böngészőeseményeket küldenek a `window`-ra. A GA4 / Meta Pixel / GTM konverziókat a sütisáv
szkriptje ezekből magától küldi (csak hozzájárulás esetén) – saját kódhoz is használhatod őket:

| Esemény | Mikor | `event.detail` |
| --- | --- | --- |
| `wm:form` | sikeres űrlapküldés (a chat üzenete is) | `{ form }` – az űrlap azonosítója, chatnél `"chat"` |
| `wm:booking` | a foglalás lépései (a sikeres foglalás: `step: "submit"`) | `{ step, client }` |

```js
window.addEventListener('wm:form', (event) => console.log('Elküldött űrlap:', event.detail.form));
```

GTM-ben a dataLayer eseményei: `wm_form_submit` (`form_id`) és `wm_booking`.

---

## 13. Beállítások: platform címe, közös értékek

**A platform címe** alapból `https://app.weboldaltmost.hu`. Egy oldalon (pl. helyi teszthez) a `.env`-ben felülírható:

```
PUBLIC_WM_API_URL=http://localhost:8000
```

A legtöbb komponensnek `apiUrl` propja is van, ha csak egy helyen kell más cím.

**A kit közös értékei** – `src/config.ts` (a kitben, nem az oldalakon):

```ts
brand: {
  name: 'WeboldaltMost',
  url: 'https://weboldaltmost.hu/',
  creditText: 'Építette és karbantartja:',
  color: '#FFE500',
},
```

Ha ezek változnak, a kitben írd át, adj ki új verziót ([15.](#15-új-kit-verzió-kiadása)), és frissítsd az oldalakat.

---

## 14. Cloudflare Pages

Új oldal (Workers & Pages → Create → Pages → a GitHub-repó):

| Mező | Érték |
| --- | --- |
| Framework preset | `Astro` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `/` (ha az oldal nem almappában van) |
| Environment variable | `NODE_VERSION` = a gépeden a `node -v` eredménye, „v” nélkül (pl. `22.12.0`) |

Utána: **Custom domains** → a domain és a `www` változat. Végül az adminban (Weboldalak → az oldal) írd be a
**Cloudflare Pages projekt nevét** – ez kell a blog és a jogi dokumentumok automatikus újraépítéséhez, és a
`*.pages.dev` előnézetekhez.

---

## 15. Új kit-verzió kiadása

A kit mappájában, ha minden módosítás kész:

1. `package.json` → `"version"` emelése (pl. `0.6.11` → `0.6.12`).
2. Ellenőrzés: `npm run check` (0 errors).
3. Kiadás – **a tag neve pontosan `v` + a verzió** (`v0.6.12`, nem `v.6.12`):

```bash
git add -A
git commit -m "0.6.12: rövid leírás"
git tag v0.6.12
git push
git push origin v0.6.12
```

4. Ellenőrzés: `git tag` – a listában ott van a `v0.6.12`.
5. Az oldalak **maguktól frissülnek**: a tag pusholása után a platform minden weboldal repójában elindítja a frissítést
   (próba build, és csak siker esetén push). Az eredmény: Admin → Rendszer → **astro-kit**. Ha egy oldalon nem sikerül,
   emailt kapsz, és az az oldal a régi verzión marad. Kézzel is mehet: `npm install github:csezooo/astro-kit#v0.6.12`, build, push.

Egy már kiadott taget ne írj felül – inkább adj ki egy újabb verziót. Elírt tag törlése:
`git tag -d ROSSZ_NEV` és `git push origin --delete ROSSZ_NEV`.

Ha csak a README változik, nem kell új verzió: elég a commit + push.