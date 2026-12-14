# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro (static site generation with islands for interactive components), vanilla JS/TypeScript for client-side logic, deploy to Netlify/Vercel/Cloudflare Pages. Backend: simple JSON file or SQLite via Astro API routes/serverless functions.

## Users

**Primario:** Alessandro, Lorenzo, Aldo, Luigi, Alessio, Roberto, Flavio, Matteo — otto amici che giocano quotidianamente a FC26 e vogliono tracciare i risultati per scoprire chi è il più forte e quale coppia vince di più.

**Situazione:** giocano partite tutti i giorni, si dividono in coppie (2v2), vogliono registrare velocemente il risultato e vedere classifiche aggiornate.

**Job:** inserire la partita fatta (chi ha giocato con chi, risultato), consultare statistiche personali e di coppia, ridere delle classifiche.

## Product Purpose

Una pagina web goliardica chiamata "FC26 - Wall Of Shake" per tracciare i risultati delle partite FC26 tra 4 amici. Obiettivo: divertirsi, prendersi in giro, e avere un "albo d'oro" visivo di chi domina e quali coppie sono imbattibili. Successo: i 4 amici la usano quotidianamente, la consultano per ridere, e i dati restano persistenti.

## Positioning

"Il tabellone delle sfide FC26 tra amici — dove ogni partita conta, ogni coppia ha la sua leggenda, e le statistiche non mentono (ma si prendono in giro)." Un foglio Excel non potrebbe copiare onestamente: la combinazione di **interfaccia giocosa a tema calcio**, **classifiche animate in tempo reale**, **storico partite con filtri**, e **persistenza dati senza account** la rende un rituale quotidiano, non un foglio di calcolo.

## Operating Context

- Uso: quotidiano, post-partita (pochi secondi per inserire risultato)
- Device: principalmente mobile (telefono in mano dopo la partita), anche desktop
- Dati: partite (data, squadra A: 2 giocatori, squadra B: 2 giocatori, risultato: vittoria/pareggio/sconfitta per squadra A), giocatori (4 fissi: Alessandro, Lorenzo, Aldo, Luigi)
- Statistiche derivate: vittorie/pareggi/sconfitte per giocatore, per coppia, win rate, streak, "miglior coppia", "peggior giocatore della settimana"
- Nessun account/login: i 4 nomi sono hardcoded, chiunque apra la pagina può inserire (fiducia tra amici)

## Capabilities and Constraints

**Funzionalità confermate:**
1. **Inserimento partita** — form rapido: data (default oggi), selezione coppia A (2 dei 4), coppia B (gli altri 2), risultato (vittoria A / pareggio / vittoria B)
2. **Classifica giocatori** — tabella: partite giocate, V, P, S, win rate, punti (V=3, P=1, S=0), streak attuale
3. **Classifica coppie** — stesse metriche per ogni combinazione di 2 giocatori (28 coppie totali)
4. **Storico partite** — lista cronologica con filtro per giocatore/coppia/data
4. **Dashboard "Wall of Shame"** — vista principale con: coppia del momento, giocatore in forma, ultima partita, stats divertenti (es. "Luigi ha perso 5 di fila 😭")
5. **Persistenza** — dati salvati su backend semplice (file JSON o SQLite via API Astro), leggibili da tutti

**Vincoli:**
- 8 giocatori fissi, nomi hardcoded (Alessandro, Lorenzo, Aldo, Luigi, Alessio, Roberto, Flavio, Matteo)
- Nessun auth, nessuna registrazione
- Interfaccia in italiano, tono goliardico/ironico
- Mobile-first, usabile con una mano post-partita
- Deploy statico su Netlify/Vercel/Cloudflare Pages (API routes come serverless functions)

**Da decidere:**
- Formato esatto backend (JSON file vs SQLite)
- Se aggiungere "stagioni" o reset periodici
- Animazioni/celebrazioni per traguardi (es. 100 partite, prima vittoria coppia)

## Brand Commitments

- **Nome:** "FC26 - Wall Of Shame" (titolo principale), "Wall of Shame" (short)
- **Tono:** goliardico, autoironico, da spogliatoio — frasi come "Il re del campo", "La coppia che non perde mai", "Luigi, smetti di perdere"
- **Colori:** verde campo (principale), bianco/giallo/arancione per accenti (cartellini, erba, maglie)
- **Tipografia:** font sportivo/condensato per titoli (es. "Chakra Petch", "Russo One", "Permanent Marker"), leggibile per tabelle
- **Iconografia:** palloni, scarpini, cartellini gialli/rossi, trofei, fischietto
- **Zero claim seri:** niente "statistiche ufficiali", tutto è "ufficiale per noi"

## Evidence on Hand

- Nomi 8 giocatori confermati: Alessandro, Lorenzo, Aldo, Luigi, Alessio, Roberto, Flavio, Matteo
- Logica partite 2v2 confermata (28 coppie possibili da 8 giocatori)
- Metriche base: V/P/S, win rate, punti, streak
- Nessun asset grafico esistente — da creare da zero
- Nessun dato storico — si parte da zero

## Product Principles

1. **Inserimento in 10 secondi** — apri, selezioni, invii, torni a ridere
2. **Leggibilità istantanea** — classifica e "chi comanda" si vedono senza scroll
3. **Personalità > precisione** — una frase ironica vale più di un decimale in più nel win rate
4. **Dati vostri, per sempre** — niente account, niente cloud misterioso, backup facile (export JSON)
5. **Mobile-first, thumb-friendly** — bottoni grandi, niente hover-only, scroll naturale

## Accessibility & Inclusion

- Contrasto AA su testi e tabelle
- Focus visibile tastiera per navigazione form
- Motion respect (prefers-reduced-motion) per animazioni classifica
- Testi alternativi su icone decorative
- Struttura heading corretta (h1 titolo, h2 sezioni, h3 sottosezioni)
- Lingua `it` dichiarata
- Touch target min 44x44px