# A Kickertool versenylétrehozási folyamatainak felmérése

Felmérve: 2026-12-06, app.kickertool.de, asztali nézetben, mind a 8 mód.
Nyers adat: `flows.json`, képernyőképek: `shots/`, exportminták: `export-sample-*`.
A felmérő szkript: `../../layout_addon/tools/survey.mjs`.

## A jelenlegi sorrend (minden módnál)

```
1. Mód választása
2. Beállítások
3. Résztvevőtípus (csapat / egyéni / páros / DYP)
4. Nevek begépelése
5. (csak egyes módoknál) Csoportok vagy ágrajz
6. Verseny neve
```

| Mód | Saját beállítás | Résztvevőtípusok | Extra lépés a nevek után |
|---|---|---|---|
| Swiss system | „Use table position” (Dutch/Monrad) | csapat, egyéni, páros, DYP | – |
| Rounds | – | csapat, egyéni, páros, DYP | Create Groups |
| Round Robin | – | csapat, egyéni, páros, DYP | Create Groups |
| Double Elimination | nincs tabellapont és bye | csapat, egyéni, páros, DYP | Create Elimination Bracket |
| MonsterDYP | – | **nincs választás**, egyből a játékoslista | – |
| Last One Standing | Number of Lives (1–10) | „Mix every round”, csapat, egyéni, páros, DYP | – |
| Whist | – (csak 4n vagy 4n+1 játékossal megy) | **nincs választás** | – |
| Elimination | nincs tabellapont és bye | csapat, egyéni, páros, DYP | Create Elimination Bracket |

### Közös beállítások (szinte minden mód ugyanazt kéri)

| Szakasz | Mező | Értékek (alapértelmezés) |
|---|---|---|
| Tables | Number of Tables | 1–200 (1) |
| Goals | Quick Entry **vagy** Goals to Win | 1–100 gól (7); Draw: be/ki |
| Winning Sets | Winning Sets | 1–10 (1) |
| Standings Points¹ | Points for Win / Draw, scarce matches | 1–100 (2 / 1), ki |
| Bye¹ | Rate Byes | ki |
| Disciplines | Disciplines | ki |

¹ Az Elimination és a Double Elimination módnál nincs.

### Névfelvitel

- **Egyéni / csapatnév:** egy név soronként, Enter után új sor jön. A sorrend a kiinduló rangsor.
- **Páros:** két név soronként.
- **DYP:** egy név soronként, és egy „Set Players” jelölő, amivel A/B (pro/amatőr, támadó/védő) tulajdonság adható.
- **Import (⇥ ikon):** névlista beillesztése, vesszővel, pontosvesszővel vagy új sorral elválasztva. `#1234 Név` formában adatbázis-azonosítót is kaphat.
- **Keverés (🔀 ikon):** a sorrend összekeverése.

## Mi ismétlődik, és mi van rossz sorrendben

1. **A játékosokat minden versenynél újra be kell gépelni.** Nincs játékoslista, csak a beillesztéses import.
2. **Az asztalok száma versenyenként külön beállítás**, pedig ez a helyszín tulajdonsága (pl. a garázsban 3 asztal van).
3. **A beállításokat minden alkalommal végig kell kattintani.** Nincs sablon, és nem jegyzi meg, mit használtunk legutóbb.
4. **A mód a résztvevők előtt dől el**, pedig a jelenlévők száma szűkíti, mi jöhet szóba
   (Whist csak 4n vagy 4n+1 játékossal; páratlan létszámnál bye lesz; DYP-hez páros szám kell).
5. **A résztvevőtípus az utolsó lépések egyike**, pedig az határozza meg, mi a „csapat”.
6. **A verseny neve a legvégén jön**, egy felugró ablakban.
7. A 8 mód 90%-ban ugyanazt kérdezi, mégis 8 külön útvonal.

## Adatcsere a Kickertoollal

| Út | Mit tud | Megjegyzés |
|---|---|---|
| Játékosimport (beillesztés) | névlista egy versenyhez | biztos, egyszerű; a beállításokat így is kézzel kell megadni |
| `.ktool` fájl importja | **teljes verseny**: beállítások, játékosok, asztalok, mód, körök | JSON (`version: "5.1"`). Nem dokumentált formátum, ki kell próbálni, hogy egy el nem indított, generált fájlt elfogad-e |
| JSON / XML export | eredmények kiolvasása | visszafelé: statisztikához, játékoslistához |

A `.ktool` legfontosabb mezői: `mode` (`swiss`, `rounds`, `round_robin`, `double_elimination`,
`monster_dyp`, `last_man_standing`, `whist`, `elimination`), `nameType` (`single`, …), `players[]._name`,
`options.numPoints`, `numSets`, `pointsWin`, `pointsDraw`, `draw`, `fastInput`, `tables[]`, `maxLostGames`, `byeRating`,
`hasDisciplines`, `useStandingsPositionInSwissSystem`.
