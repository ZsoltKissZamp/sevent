# Sevent – csocsóverseny-szervező

Önálló, csak böngészőben futó app (React + Vite). A Kickertool versenyindítási
folyamatait gyúrja egy logikus sorrendbe. Laptopon, tableten és telefonon is használható.
Minden adat a böngésző IndexedDB-jében van; mentés JSON-ba a **Beállítások** oldalon.
(A korábbi „Spinoble” néven mentett adatokat az app első indításkor magától átveszi.)

Online, regisztrációs eseményekhez és versenyekhez (jelentkezés, meghívás, bejelentkezés QR-ral,
élő nézet, a játékosok eredménybeírása) a **play.macsok.org** való: a versenymotor másolata ott
a `shared/engine/` alatt él. A két másolat külön fejlődik; motorjavítást mindkettőbe érdemes átvinni.
A szerveres szinkron kísérlete a `feature/qr_code_support` ágon archívumként maradt meg.

## Futtatás

```bash
npm install
npm run dev        # fejlesztői szerver
npm run build      # dist/ – statikus fájlok, bárhonnan kiszolgálható (base: './')
npm test           # motor-tesztek (Vitest)
npm run typecheck
CHROME_PATH=~/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome node tools/e2e.mjs
                   # végigkattintja az appot, képek: tools/out/
node tools/e2e-phone.mjs   # ugyanez telefonméretben (390×844, érintés), képek: tools/out/phone-*
```

## Fogalmak

| Fogalom | Mi ez |
|---|---|
| **Játékos** | Egyszer veszed fel, utána minden versenyben újrahasználható (szint A/B, poszt, statisztika). |
| **Helyszín** | Pl. „Garázs”, 3 asztallal és alapértelmezett szabályokkal. |
| **Alkalom** | Helyszín + nap + jelenlévők („ma 8-an vagyunk”). Egy alkalmon több verseny is futhat. |
| **Verseny** | Rendszer × csapatforma × asztalok × szabályok, a jelenlévőkből. |
| **Szabály-sablon** | Gyakori szabálycsomag (gólszám, szettek, pontok), egy kattintással betölthető. |

## Az új sorrend (Kickertoolhoz képest)

Kickertool: rendszer → beállítások → játékosok begépelése, minden versenynél újra.

Sevent: **Helyszín → Ki van itt? → Rendszer → Asztalok és szabályok → Indítás**

- A jelenléti lista az előző alkalomból töltődik.
- Az asztalok és a szabályok a helyszínről jönnek.
- **Gyors indítás – mint legutóbb**: egy kattintás.
- **Újra ugyanígy**: ugyanaz a verseny még egyszer.

A felmérés: [research/FLOWS.md](research/FLOWS.md).

## Rendszerek

| Rendszer | Mit tud |
|---|---|
| Svájci | Köröként sorsol, visszavágó nélkül; a szabadkört a leggyengébb kapja, aki még nem kapott. |
| Körmérkőzés | Csoportokkal (kígyó-elosztás) vagy oda-vissza. |
| Folyamatos körök | Annyi kört játszotok, amennyit akartok. |
| Egyenes kiesés | Kiemelés, szabadkörök, 3. helyért mérkőzés. Eredményjavításkor a további ág újraszámol. |
| Dupla kiesés | Két vereségig: felső és alsó ág, nagydöntő. Visszavágó csak akkor van, ha az alsó ágról érkező nyeri a nagydöntőt. |
| MonsterDYP | Köröként új pár, A+B párosítás, igazságos kimaradás. |
| Last One Standing | Életekkel, a végén 1v1. |
| Whist | Előre kész menetrend: mindenki mindenkivel egyszer párban, kétszer ellene. 4–32 fő, 4n vagy 4n+1 játékossal (4, 5, 8, 9, 12, 13 stb.). |

**Csapatforma:** egyéni, fix párok (kézzel), sorsolt fix párok (DYP), körönként új pár.

**Asztalok:** ha több a meccs, mint az asztal, a többi meccs várakozik, és automatikusan asztalt kap, amint felszabadul egy. Egy játékos sosem kerül egyszerre két asztalra.

## Nyelvek

11 nyelv: magyar, román, valamint a Kickertool nyelvei (angol, német, holland, dán, francia,
olasz, portugál, orosz, kínai). Az első indításkor a böngésző nyelvét veszi, utána a
**Beállítások** oldalon (vagy az üdvözlő képernyőn) váltható; a választást megjegyzi.

- A szövegek a `src/i18n/` mappában vannak, nyelvenként egy fájl. A forrás a `hu.ts`: ha oda új
  kulcs kerül, a fordító (TypeScript) jelzi, melyik nyelvből hiányzik.
- `{n}` és hasonló helyőrzők; a darabszámos szövegeknél a nyelv saját többes számát használja
  (pl. oroszul 1 стол / 2 стола / 5 столов).
- A motor nem tartalmaz szöveget: hibaüzenet helyett kulcsot ad vissza, azt a felület fordítja.
- A már elmentett nevek (helyszín, asztal, automatikus versenynév) annak a nyelvnek a szövegével
  maradnak, amelyikben létrehoztad őket.
- A nem magyar/angol fordításokat anyanyelvi szemmel érdemes átnézni.

## Oldalsáv

Asztali gépen és tableten a bal alsó `«` gombbal ikonsávvá csukható (a beállítást megjegyzi).
Telefonon helyette alsó menüsor van.

## Telefonon (720px alatt)

- Alsó menüsor a bal oldali sáv helyett.
- Az eredménybeírás alulról felcsúszó panel, nagy gólgombokkal.
- A versenyoldalon Meccsek / Tabella fül, a fő teendő (Következő kör, Lezárás) pedig mindig a képernyő alján van.
- Az ágrajz oldalra lapozható, a táblázatokból eltűnnek a kevésbé fontos oszlopok.

## Még nincs benne

- `.ktool` export/import (a formátum mintái: `research/`)
- Telepíthető app (ikon a kezdőképernyőn, offline indulás)

## Szerkezet

```
src/domain/types.ts       adatmodell
src/engine/               sorsolás, tabella, eredmények (UI-független, tesztelve)
  double.ts               dupla kiesés: ágrajz-felépítés és feloldás
  whist.ts                Whist-menetrendek (ciklikus alapkörök)
src/i18n/                 nyelvek (hu.ts a forrás), nyelvválasztás, oldalsáv-állapot
src/store/store.ts        zustand + IndexedDB
src/ui/                   oldalak és komponensek
tools/e2e.mjs             böngészős végigjárás (asztali)
tools/e2e-phone.mjs       böngészős végigjárás (telefon)
```
