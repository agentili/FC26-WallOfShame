# Piano deploy FC26-WallOfShame su https://…myfritz.net:30443/FC26/

Ultimo aggiornamento: 2026-12-10 (ricognizione eseguita, nessuna modifica fatta)

## 1. Stato verificato (fatti, 10/12/2026)

| Pezzo | Stato reale |
|---|---|
| Dominio FritzBox | `94z8ppoemd4qoscr.myfritz.net:30443` → forward router già esistente verso `192.168.178.177:30443` |
| Caddy esterno | LXC Proxmox **VMID 106** (`pve`), IP `192.168.178.177`, systemd Caddy, TLS Let's Encrypt valida per il dominio, porta 80 con redirect 308 |
| iKuck | Caddy esterno → `192.168.178.102:8080` (Caddy interno HTTP-only). Pubblico OK: `/version.json` = iKuck 1.20.1 buildId `343a0c5` |
| FC26 (app) | Astro statico + `server.mjs`custom, container Docker su **192.168.178.102**, mappata `3001→3000`, volume dati `fc26-wall-of-shame_fc26-data` (`matches.json` reale presente, API `/api/matches` risponde) |
| Healthcheck FC26 | **unhealthy**: `wget http://localhost:3000/` risolve ::1 e fallisce (busybox wget, nessuna fallback IPv4). Da correggere con `127.0.0.1` |
| Repo FC26 | `/home/hermes/fc26-wall-of-shame`, git `agentili/FC26-WallOfShame`, HEAD `f0178ca`, working tree pulita a meno di `dist.tar.gz` untracked |

### Perché il path da solo non basta (il nodo tecnico)

L'app usa path assoluti ovunque:

- HTML generato: `src="/entry.js"`, `href="/_astro/…css"`, `href="/styles/global.css"`, `href="/favicon.svg"` (in `src/layouts/BaseLayout.astro`)
- JS client (`public/entry.js`): `fetch('/api/matches')`, `fetch('/api/leaderboard')`

Con un semplice `handle_path /FC26/*` in Caddy questi vengono chiesti alla **root del dominio** e finiscono su iKuck (fallback SPA) → asset rifiutati (MIME html) e API sbagliate. Serve un build «subpath-aware».

### Rischio service worker iKuck (critico, verificato nel codice)

Il SW di iKuck ha scope `/` e `NavigationRoute` con denylist solo `/^\/v1\//`
(`iKuck/frontend/src/sw.ts:10`). Su un browser che ha visitato iKuck, navigare a
`/FC26/` servirebbe `index.html` di iKuck dalla precache, **non** FC26 dalla rete.
Va aggiunta `/^\/FC26\//` alla denylist e va ridistribuito il frontend iKuck
(solo Caddy iKuck, nessuna migration). Finché non avviene, FC26 sotto path
funziona solo per browser «puliti».

## 2. Obiettivo e Definition of Done

- `https://94z8ppoemd4qoscr.myfritz.net:30443/FC26/` serve FC26 (HTML con asset
  `/FC26/…` corretti, API `/FC26/api/…` funzionanti in lettura/scrittura).
- iKuck invariato: `/version.json` stesso buildId (o nuovo buildId solo-SW se si
  include la fix denylist), `/` 200, `/v1/auth/session` 200 `{"authenticated":false}`.
- Rollback possibile in ≤5 minuti per entrambi i pezzi (backup Caddyfile + immagine FC26 pre-deploy + backup `matches.json`).

## 3. Decisione architetturale

**Opzione A — path su stessa porta (richiesta):** riuso `:30443`, Caddy esterno
instrada `/FC26/*` → `192.168.178.102:3001`. Nessuna nuova porta sul router.
Richiede: modifica app FC26 subpath-aware + fix SW iKuck + redeploy frontend iKuck.

**Opzione B — porta dedicata (fallback):** nuova forward router `30444 → .177:30444`,
URL `https://…myfritz.net:30444/`, origine diversa → nessun conflitto SW, app
invariata, solo un site block in più su Caddy. Più semplice e isolata, meno elegante.

Raccomandazione: **A** come da richiesta, con **B** come fallback se la fix SW
iKuck non si vuole accoppiare al deploy.

## 4. Piano di esecuzione autonomo (fasi)

> Regola: un writer per fase, readback dopo ogni mutazione, backup prima di ogni
> cambio di produzione. Nessun `down -v`, nessun volume toccato.

### Fase 0 — Prerequisito manuale di Alessandro (unico blocco esterno)
Accesso SSH alla LXC Caddy 106 (oggi `hermes@`/`root@192.168.178.177` rifiutati):
dalla console Proxmox, una riga:

```bash
pct exec 106 -- bash -c 'mkdir -p /root/.ssh && echo "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIH1BxMcoN+yEf9TEqGXonJSeLyKhrHoQVN8lRq4+EfZG hermes@hermesagent" >> /root/.ssh/authorized_keys && chmod 700 /root/.ssh && chmod 600 /root/.ssh/authorized_keys'
```

Router: **nessuna nuova apertura necessaria** per l'opzione A (la 30443 è già
forwardata a .177). Per l'opzione B: forward `30444/TCP → 192.168.178.177:30444`.

### Fase 1 — Readback e backup Caddy esterno (.177)
- `cat /etc/caddy/Caddyfile`, `systemctl status caddy`, `ss -tlnp` (confermare site `:30443` e upstream iKuck atteso)
- Backup timestampato del Caddyfile su .177 (`*.bak-YYYYMMDD`) + copia locale; hash registrato nel piano

### Fase 2 — FC26 subpath-aware (locale, nessuna produzione toccata)
- `astro.config.mjs`: aggiungere `base: '/FC26/'`
- `src/layouts/BaseLayout.astro`: i 4 path assoluti → prefissati con `import.meta.env.BASE_URL`
- `public/entry.js`: fetch relativi (`api/matches`, `api/leaderboard`, delete) — funzionano sia sotto `/FC26/` sia in locale a root
- `server.mjs`: strip opzionale del prefisso `BASE_PATH` (env, default `/FC26`) così l'app risponde anche a `102:3001/FC26/…`
- `docker-compose.yml`: healthcheck `127.0.0.1` invece di `localhost`; env `BASE_PATH=/FC26`
- Build locale + test su server usa-e-getta con copia dei dati: `GET /FC26/`, asset `/_astro` con MIME corretto, `GET/POST/DELETE /FC26/api/matches` con cleanup del record di prova

### Fase 3 — Deploy FC26 su .102
- Backup `matches.json` dal volume; tag immagine corrente come rollback (`fc26-wall-of-shame:pre-subpath`)
- Build nuova immagine, ricrea **solo** il container `fc26-wall-of-shame` (stesso volume `fc26-data`)
- Verifica LAN: `http://192.168.178.102:3001/FC26/`, `/FC26/api/matches`, healthcheck healthy, dati invariati (stesso conteggio)

### Fase 4 — (solo Opzione A) Fix SW iKuck
- `iKuck/frontend/src/sw.ts`: denylist `/^\/v1\//` → `[/^\/v1\//, /^\/FC26(\/|$)/]`
- Redeploy **solo frontend/Caddy iKuck** secondo skill `ikuck-deployment` (mai toccare Postgres/Redis; verificare buildId nuovo e API `/healthz` interna)

### Fase 5 — Caddy esterno: rotta /FC26/
Inserire **prima** dell'handle iKuck esistente (da preservare byte-a-byte), es.:

```caddyfile
handle_path /FC26/* {
    reverse_proxy 192.168.178.102:3001
}
# /FC26 senza slash → redirect gestito con:
# handle /FC26 { redir * /FC26/ 308 }
```

- `caddy validate`, poi `systemctl reload caddy` (niente restart se reload disponibile)
- Log Caddy senza errori

### Fase 6 — Verifiche pubbliche (gate finale)
- `curl` pubblici: `/FC26/` 200 html, asset `/FC26/_astro/*` 200 con MIME corretto, `/FC26/api/matches` JSON uguale alla LAN, POST+DELETE di prova con cleanup
- Regressione iKuck: `/version.json`, `/`, `/v1/auth/session`
- Browser reale con SW iKuck registrato in precedenza: `/FC26/` mostra FC26 (non iKuck) — prova la fix Fase 4

### Fase 7 — Rollback (se un gate fallisce)
- Caddy: ripristino Caddyfile da backup + reload (iKuck torna esattamente com'era)
- FC26: rollback immagine taggata in Fase 3 (+ restore `matches.json` solo se i dati risultano alterati dai test)
- SW iKuck: rollback al buildId precedente solo se la Fase 4 crea problemi (il vecchio SW resta comunque valido)

## 5. Rischi residui dichiarati

- ⚠️ `/FC26` senza trailing slash: gestito con redirect esplicito (Fase 5), altrimenti `handle_path` non matcha.
- ⚠️ Asset con `base` Astro: accesso diretto LAN `102:3001/` a root continuerà a servire HTML ma con riferimenti `/FC26/…`; funzionerà grazie allo strip in `server.mjs` (Fase 2), URL canonica resta quella pubblica.
- ⚠️ Browser con SW iKuck vecchio (prima della Fase 4): `/FC26/` degrada a iKuck finché il SW non si aggiorna — accettabile solo come transitorio dichiarato, non come stato finale.
- ⚠️ Certificato: nessun cambio (stesso hostname `:30443`, cert Let's Encrypt esistente) in Opzione A; in Opzione B Caddy emetterà/riuserà il cert per lo stesso hostname sulla nuova porta.
