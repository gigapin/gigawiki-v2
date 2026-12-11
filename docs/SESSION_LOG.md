# GiGaWiki V2 — Session Log

> **Scopo:** dare a una nuova sessione un punto di partenza senza rileggere tutto.
> Il documento di riferimento per *cosa* va fatto resta [`GIGAWIKI_V2_TASKS.md`](./GIGAWIKI_V2_TASKS.md);
> qui si registra *cosa è già stato fatto*, *cosa è in corso* e *dove ci si è fermati*.

**Come usarlo**

- All'inizio di una sessione: leggi «Stato attuale», «Scostamenti dalla specifica» e «Prossimi passi». Il resto è storico.
- Alla fine di una sessione: aggiungi una voce in cima a «Log delle sessioni» e aggiorna la tabella di stato se qualche task è avanzato.
- Regola: una riga di log deve dire *cosa è cambiato* e *cosa resta aperto*, non raccontare il procedimento.

---

## Stato attuale

**Aggiornato al:** 2026-11-08

| | |
|---|---|
| Branch di lavoro | `dev` come riferimento storico; nessuna verifica Git in questa sessione |
| Remote | `git@github.com:gigapin/gigawiki-v2.git` |
| Task completati | IMG01–IMG05 (libreria immagini) implementati l'8 novembre, decima migrazione applicata dall'utente e caricamento dalla libreria confermato nel browser; EXT01–EXT07 implementati e verificati localmente il 4 novembre; 40 / 40 obiettivi principali implementati con scostamenti concordati; F01–F14 chiusi nel codice. Confronto statico V1 completato e incrementi R01–R15 implementati secondo le scelte approvate; import M01–M03 escluso; parità totale non certificata |
| Fase corrente | **Libreria immagini attiva in locale** (dieci migrazioni applicate; collaudo manuale di modifica/inserimento/eliminazione da completare). **API esterne completate e attivate sul database locale**, con nona migrazione applicata dopo backup e ripristino verificato; rilascio remoto da eseguire. Resta il **collaudo operativo** precedente — nove migrazioni ora applicate nell’app, Prisma rigenerato, renderer PDF configurato e app locale avviata. Corretti gateway PDF, riapertura tabelle, layout mobile e benvenuto email. Modifiche lasciate nel workspace; conferme manuali residue e CI del candidato finale aperte |
| Backend | Audit F01–F14 e incrementi R01–R15 implementati. 357 test ordinari, 3 renderer e 31 PostgreSQL temporaneo superati; benvenuto accodato dopo verifica email con protezione dai duplicati. Vedere il rapporto del 3 novembre |
| Frontend | Login, Register, Verify email, ForgotPassword, ResetPassword, AcceptInvite, Dashboard, Subjects, Project detail, scelta destinazione nuova pagina, reader ed editor Tiptap. Bozza/pubblicazione, breadcrumb, tema light/dark, upload e resize immagini, link, syntax highlighting, autosave, drawer revisioni, menzioni e menu contestuale implementati. Tag Project via modal, preferiti/commenti nel reader Page, sidebar con Section, ricerca per Project, spostamento Project, toolbar completa e logo implementati; Settings complete (Profile, Password, Appearance, Users, Invites, App Settings). Libreria Images con ritaglio/rotazione/specchio (copie) e selettore "Insert image" nell'editor |
| CI/CD | Ultimo esito storico registrato: cinque job verdi su `30c09c5`, run 38882985629. Smoke PDF esteso al gateway host; workflow validato localmente. Nessuna CI remota verificata in questa sessione; operazioni Git esclusivamente dell’utente |

**Libreria immagini — 8 novembre:** [IMG01–IMG05](GIGAWIKI_V2_TASKS.md#fase-7--libreria-immagini) implementati: pagina `/images`, editor con `react-easy-crop` (MIT) ed elaborazione sharp lato server, selettore nell'editor di pagina. Migrazione `20261108000000_image_library` applicata dall'utente al database locale; caricamento dalla libreria confermato funzionante dall'utente dopo la correzione dell'uploader. 372 test API e 268 web superati.

**API esterne — 4 novembre:** [EXT01–EXT07](GIGAWIKI_V2_TASKS.md#fase-6--api-esterne-di-sola-lettura) implementati e verificati nel workspace: API key revocabili, letture pubbliche/pubblicate per Project e Settings → API and integrations. Nona migrazione verificata su PostgreSQL 16 temporaneo e poi applicata al database locale dopo backup; 18 nuove integrazioni esterne e 31 preesistenti superate, insieme a 357 test API ordinari, 260 frontend e typecheck/lint/build. [Contratto, risultati e attivazione](EXTERNAL_READ_API.md). Attivazione locale verificata con inserimento chiave/concessione in transazione annullata; nessuna pubblicazione o operazione Git. Le verifiche browser/SMTP del 3 novembre restano storiche e non sono state ripetute.

**Verifica del 3 novembre:** [V2_VALIDATION_2026-11-03.md](V2_VALIDATION_2026-11-03.md). Il database dell’app aveva già tutte le otto migrazioni: verificati stato Prisma e checksum, senza applicare nuove migrazioni. Backup privato in `.tools/backups/20261103-121953/`, ripristinato su PostgreSQL temporaneo e confrontato su tutte le 16 tabelle. Segreto PDF configurato nel solo `.env` locale; renderer isolato e gateway loopback avviati. Chromium reale con account sintetici ha verificato i flussi descritti nel rapporto; E01–E05 sono stati provati con SMTP reale verso Mailpit locale, senza inviare messaggi a caselle esterne. Restano i sottocasi manuali indicati nel rapporto e la consegna alla casella dell’utente.

**Riferimento storico della base (16 ottobre):** `f6be5ca` (`feat: permissions set`), su `dev`, coincidente con il branch remoto controllato il 16 ottobre. Include gli interventi F01–F14 e le modifiche della chiusura del 14 ottobre, precedentemente descritte come locali. Le verifiche del database dell'app e l'attivazione della policy del 14 ottobre restano storiche: non sono state ripetute né modificate in questo ciclo.

**Verifiche storiche della base (16 ottobre):** `./bin/pnpm turbo typecheck lint test build` superato: 11 task, 6 da cache, 343 test API ordinari e 218 frontend (29 file). Sette migrazioni applicate da zero su PostgreSQL 16 temporaneo dedicato `gigawiki_test`; 20 test DB superati (8 API, 3 Settings, 9 parità/concorrenza), nessuna scrittura sul database dell'app. CI base `f6be5ca` verde nei quattro job: [run 38570737573](https://github.com/gigapin/gigawiki-v2/actions/runs/38570737573). Nessun collaudo browser o invio email in questo ciclo; [guida manuale](V2_MANUAL_TESTS.md) pronta. Docker/storage/MinIO/SMTP restano verifiche del 14 ottobre, non ripetute perché l'implementazione non cambia. La V2 resta aperta fino agli esiti manuali e alla CI del candidato finale.

**Nuovo riferimento V1 (16 ottobre):** [V1_V2_FEATURE_COMPARISON.md](V1_V2_FEATURE_COMPARISON.md), confronto del checkout V1 `0a1a08d` con V2 `47cee08` (ultimo commit pubblicato del ciclo precedente, CI [38873527081](https://github.com/gigapin/gigawiki-v2/actions/runs/38873527081) verificata verde in quel ciclo). PDF singola pagina confermato nella V1; gap e proposte separati dalle scelte concordate. Audit statico, senza avvio della V1, import, nuove verifiche runtime o scritture ai dati.

---

## Stato per task

Legenda: ✅ fatto · 🟡 parziale · ⬜ non iniziato

### Fase 1 — Repo & Tooling

| # | Task | Stato | Note |
|---|---|---|---|
| 1 | Monorepo Turborepo + pnpm | ✅ | |
| 2 | `docker-compose.yml` | ✅ | Meilisearch inutilizzato rimosso dal Compose; volumi dati esistenti conservati. |
| 3 | ESLint, Prettier, Husky, Commitlint | ✅ | |

### Fase 2 — Shared

| # | Task | Stato | Note |
|---|---|---|---|
| 4 | `packages/shared` — types + schemi Zod | ✅ | Schemi usati a runtime; wire diretto e page/limit mantenuti, errori uniformi (scostamento concordato). |

### Fase 3 — Backend

| # | Task | Stato | Note |
|---|---|---|---|
| 5 | Bootstrap Fastify | ✅ | Validazione centrale e errori uniformi; successi diretti mantenuti come concordato. |
| 6 | Plugin Fastify | ✅ | Refresh 10/min, configurazione durata refresh e sessioni development preservate. |
| 7 | Schema Prisma + migrazione iniziale | ✅ | Otto migrazioni già applicate nell’app, stato e checksum verificati il 3 novembre; nessuna nuova applicazione durante il controllo. |
| 8 | Migrazione full-text search Postgres | ✅ | `add_search_vector` + `restore_search_vector` |
| 9 | Singleton `lib/` | ✅ | Client e helper slugify, storage locale/S3, accesso gerarchico e salvataggi/attività atomici. |
| 10 | Modulo Auth | ✅ | login, logout, refresh, register, forgot/reset password, verify email, accept invite, me |
| 11 | Modulo Users | ✅ | incluso upload avatar e invito |
| 12 | Modulo Subjects | ✅ | CRUD/attività, includeDeleted Admin e accesso gerarchico; login obbligatorio concordato. |
| 13 | Modulo Projects | ✅ | CRUD, spostamento Subject, attività atomiche e accesso gerarchico; includeDeleted Admin. |
| 14 | Modulo Sections | ✅ | CRUD e riordino con attività atomiche, accesso gerarchico e controlli proprietario/Admin. |
| 15 | Modulo Pages | ✅ | CRUD, ricerca raggruppata e salvataggio atomico; expectedRevision, summary e conflitto 409. |
| 16 | Modulo Revisions | ✅ | Cronologia Editor/Admin filtrata per accesso; restore atomico con snapshot e attività. |
| 17 | Modulo Comments | ✅ | Commenti/risposte e modifiche registrati atomicamente; UI nel reader Page. Pannelli Project/Section rimossi su richiesta del 3 novembre. |
| 18 | Tags, favorites, views, activities | ✅ | Preferiti/tag/visite filtrati per accesso, attività reali e feed personale. |
| 19 | Modulo Images | ✅ | WebP, storage locale/S3 e driver persistito per asset; protezioni traversal/symlink, volume Docker. |
| 20 | Modulo Settings | ✅ | GET /settings pubblico; logo selezionabile/rimuovibile e SITE_LOGO_URL derivato per UI/email. |
| 21 | Worker BullMQ | ✅ | `email.worker.tsx`, `image.worker.ts` |
| 22 | Template React Email | ✅ | Invite, ResetPassword, VerifyEmail, Welcome con nome e logo configurabili. |
| 23 | Seed Prisma | ✅ | |

### Fase 4 — Frontend

| # | Task | Stato | Note |
|---|---|---|---|
| 24 | Bootstrap React + Vite + Tailwind + shadcn | ✅ | shadcn nei nuovi form e primitive condivise; dark iniziale e light selezionabile, migrazione degli stili precedenti incrementale. |
| 25 | TanStack Router + Query + client axios | ✅ | Rotte auth, dashboard, subject/project, `/new-page`, `/projects/$projectSlug/sections/$sectionSlug/pages/new`, `/pages/$slug`, `/pages/$slug/edit`. Query `section` per ripristinare la sezione nel Project |
| 26 | Store Zustand | ✅ | `auth.store.ts`, `settings.store.ts` |
| 27 | Componenti di layout | ✅ | Sidebar Subject/Project/Section lazy; ricerca raggruppata per Project. |
| 28 | Pagine auth | ✅ | Login, Register, VerifyEmail, AuthLayout, reinvio verifica, ForgotPassword, ResetPassword e AcceptInvite. Inviti avviano la sessione; errori e validazione coperti in jsdom. Resta verifica browser/SMTP |
| 29 | Dashboard | ✅ | Statistiche Admin reali, feed personale, preferiti e visite; rimossi valori inventati. |
| 30 | Pagine Subjects / Projects / Sections | ✅ | Selector/spostamento Subject del Project, tag via modal e sezioni selezionabili con azioni a icone nel riquadro sinistro; pannelli social rimossi su richiesta. |
| 31 | Page view + editor Tiptap | ✅ | Reader con menu azioni accanto al titolo, tag via modal e navigazione prima dei commenti; toolbar editor completa, restricted/proprietario, salvataggio atomico e 409 con bozza preservata. |
| 32 | Drawer revisioni | ✅ | Cronologia/anteprima Editor/Admin; restore atomico con summary, conferma e navigazione allo slug ripristinato. |
| 33 | Componente commenti | ✅ | Thread paginati, risposte espandibili, avatar, markdown-lite, modifica/eliminazione e cache ottimistica con rollback. Integrato nel reader Page; pannelli Project/Section rimossi su richiesta del 3 novembre, API conservate. |
| 34 | Pagine settings | ✅ | Profilo, password, tema locale, Users e Invites Admin, App Settings con upload/rimozione logo. Prove browser/SMTP ancora aperte. |
| 35 | Hook TanStack Query | ✅ | Hook e adapter tipizzati in `src/api`; query key condivise con filtri/paginazione, cache CRUD centralizzata, login/logout condivisi, ricerca cancellabile e upload tramite mutazioni. Bootstrap/loader/Tiptap usano adapter senza hook dove necessario. ESLint impedisce HTTP e hook di trasporto nei consumatori |

### Fase 5 — Test, CI/CD, GitHub

| # | Task | Stato | Note |
|---|---|---|---|
| 36 | Test backend | ✅ | 357 test ordinari e 31 PostgreSQL superati (8 API + 3 Settings + 9 parità + 11 incrementi); solo DB temporaneo gigawiki_test, con gli isolamenti documentati. |
| 37 | Test componenti frontend | ✅ | 252 test Vitest su 33 file; regressioni su tabelle, Dashboard, menu reader/Create e toolbar editor incluse. Chromium reale eseguito il 3 novembre; sottocasi manuali residui nel rapporto. |
| 38 | Dockerfile per l'API | ✅ | Build shared e packaging pnpm deploy/Prisma; immagine compilata e smoke runtime shared/Prisma/storage locale superato. |
| 39 | GitHub Actions CI | ✅ | quality, test-api, test-web, test-pdf e build; 30 integrazioni PostgreSQL e smoke PDF sul gateway host. Ultima CI remota registrata su 30c09c5; ogni nuovo candidato richiede CI sul proprio SHA a cura dell’utente. |
| 40 | Init repo GitHub | ✅ | CONTRIBUTING e README aggiornati; main/dev mantenuti. Main protetto: PR, quattro check CI, branch aggiornato, conversazioni risolte, niente bypass Admin/force push/eliminazione. Zero review esterne confermate dall’utente, unico collaboratore. Repo pubblico conservato. Vedere REPOSITORY.md |

---

### Fase 6 — API esterne di sola lettura

Stati riferiti al codice e alle verifiche locali; attivazione sul database locale eseguita dopo backup, rilascio remoto ancora da eseguire. [Contratto e risultati](EXTERNAL_READ_API.md).

| Task | Stato | Risultato atteso |
|---|---|---|
| EXT01 — Contratto API e tipi condivisi | ✅ | DTO e schemi conformi al contratto documentale |
| EXT02 — Persistenza chiavi | ✅ | Hash, concessioni Project e migrazione |
| EXT03 — Autenticazione e policy esterne | ✅ | Solo lettura, nessun bypass Admin o policy disattivata |
| EXT04 — Gestione chiavi | ✅ | Creazione, elenco e revoca con sessione utente |
| EXT05 — Consultazione wiki | ✅ | Project → Section → Page, paginazione e HTML |
| EXT06 — Impostazioni | ✅ | Gestione autonoma delle chiavi e copia iniziale |
| EXT07 — Collaudo e guida | ✅ | Integrazioni, regressioni e guida verificata |

### Fase 7 — Libreria immagini

Migrazione applicata al database locale dall'utente; caricamento dalla pagina Images e dall'editor confermati nel browser. Le altre voci sono verificate con test automatici, non ancora con collaudo manuale.

| Task | Stato | Risultato atteso |
|---|---|---|
| IMG01 — Schema e migrazione | ✅ | Dimensioni, peso e `parentId`; migrazione applicata in locale |
| IMG02 — API libreria | ✅ | Elenco, rinomina, modifica come copia, utilizzo, eliminazione con 409 |
| IMG03 — Pagina Images | ✅ | Upload multiplo confermato nel browser; griglia, ricerca, filtri, azioni |
| IMG04 — Editor di ritaglio | 🟡 | Test automatici superati; collaudo manuale da fare |
| IMG05 — Selettore nell'editor | 🟡 | Upload dal selettore confermato; "Insert" ed "Edit & insert" da collaudare |

## Scostamenti dalla specifica

Punti in cui il codice si discosta da `GIGAWIKI_V2_TASKS.md`. Vanno **letti prima** di «completare» il task corrispondente, altrimenti si rischia di riscrivere scelte già prese di proposito.

1. **Test backend (task 36).** 357 prove ordinarie e 31 integrazioni PostgreSQL superate. Le 8 integrazioni API e le 3 Settings mantengono il rollback concordato; i 9 casi di parità e gli 11 degli incrementi usano commit e pulizia delle fixture su `gigawiki_test` temporaneo. Otto migrazioni verificate da zero sui test e già presenti nell’app; nessuna nuova migrazione applicata al database dell’app durante il controllo del 3 novembre. Redis/coda email e S3 rimangono simulati nei test pertinenti. Vedere [DATABASE_TESTS.md](DATABASE_TESTS.md) e [PARITY_IMPLEMENTATION.md](PARITY_IMPLEMENTATION.md).
2. **Env consolidato (14 ottobre).** Configurazione unica in `apps/api/src/config/env.ts`; eliminato il re-export inutilizzato `lib/env.ts`, aggiornata la guida locale.
3. **Login obbligatorio e policy concordata.** PUBLIC è leggibile dagli utenti autenticati; PRIVATE, restricted e bozze seguono i vincoli gerarchici documentati in [PARITY_IMPLEMENTATION.md](PARITY_IMPLEMENTATION.md). Il gate `ENFORCE_CONTENT_ACCESS=true` è attivo sull’app locale dopo audit e conferma del 14 ottobre; il filtro sugli antenati eliminati è sempre applicato.
4. **Meilisearch rimosso (14 ottobre).** Ricerca PostgreSQL mantenuta; servizio e dichiarazione volume inutilizzati rimossi dal Compose senza eliminare i volumi dati esistenti.
5. **Dockerfile più elaborato della specifica (task 38).** La versione reale usa `pnpm deploy --prod --legacy`, ricopia a mano `.prisma/client` e rimuove sottoalberi non raggiungibili a runtime per dimezzare l'immagine. I commenti nel file spiegano il perché di ogni passaggio: non semplificarlo senza rileggerli.
6. **Design system — migrazione avviata.** Tema e font unificati il 2026-10-07 in `styles/tokens.css`, con alias per il codice esistente e palette cover condivisa. shadcn è usato nelle nuove schermate; restano stili inline e icone custom nelle vecchie pagine. L'audit del 14 settembre fotografa lo stato precedente.
7. **`bin/pnpm` invece di corepack.** Il Dockerfile usa `corepack enable`, che funziona su `node:22-alpine` ma si romperà quando si alzerà la base image: corepack non è più incluso nelle versioni recenti di Node. In locale il problema è già stato aggirato con il wrapper `bin/pnpm` (vedi sessione del 2026-09-09).

---

8. **Cronologia riservata a Editor/Admin.** Su richiesta dell’utente, i Guest non possono vedere né interrogare lista/dettaglio revisioni: 403 API, pulsante nascosto e drawer non montato. Questa scelta prevale sulle letture pubbliche descritte nel task 16.

9. **Semplificazione Project/Section (3 novembre).** Tag Project via modal multiplo accanto a Edit, niente preferiti/commenti nei contenitori. Lista sezioni con soli titoli selezionabili e azioni a icone nel medesimo riquadro; rimossi frecce e drag di riordino dalla UI Project, conservando l’API. Le vecchie descrizioni dei pannelli social/riordino sono storiche rispetto a questa scelta dell’utente.

10. **Reader centrato sul contenuto (3 novembre).** Tutte le azioni pagina nel menu a tre puntini verticali all’estrema destra della riga del titolo: modifica, cronologia, tag, preferito, PDF e cancellazione secondo i permessi esistenti. Icona da 24 px e area cliccabile da 44 px. Autore e contenuto seguono subito il titolo, tag gestiti in modal; precedente a sinistra e successiva a destra sotto il contenuto, prima dei commenti.

11. **Editor ordinato (3 novembre).** Tiptap conservato; toolbar con icone/tooltip e gruppi per cronologia, stile, formattazione, colori, allineamento/liste, inserimenti e strumenti. Paragraph/H1–H4 in un unico select, allineamento e inserimenti in menu; opzioni tabella/linguaggio visibili solo nel blocco pertinente. Visibilità, restrizioni e proprietario raccolti in Page settings richiudibile, lasciando spazio alla scrittura.

## Prossimi passi — ripresa del lavoro

Gli incrementi approvati R01–R15 sono implementati secondo [V1_FEATURE_IMPLEMENTATION.md](V1_FEATURE_IMPLEMENTATION.md), con revisioni conservate e migrazione dati V1 esclusa.

**API esterne completate:** EXT01–EXT07 chiusi nel codice e nelle verifiche locali. Attivazione locale completata dopo backup e ripristino verificato: tutte le nove migrazioni sono applicate. Ricaricare Settings → API and integrations e creare la chiave. Per altri ambienti seguire il [contratto e la guida](EXTERNAL_READ_API.md#attivazione-e-comandi-di-verifica). Git e rilascio restano gestiti dall'utente; i collaudi operativi preesistenti sotto restano aperti.

1. Completare i sottocasi browser ancora aperti nel [rapporto del 3 novembre](V2_VALIDATION_2026-11-03.md); la matrice B01–B26 resta la guida, senza equiparare le prove parziali al collaudo completo.
2. Il proprietario verifica la consegna nella propria casella e la resa grafica dei messaggi. Invito/verifica/reset/reinvio/token sono stati verificati in ambiente isolato con Mailpit; non certificano la consegna esterna.
3. Il proprietario gestisce le modifiche Git e controlla i cinque job CI sul candidato finale, incluso `test-pdf`. Nessun merge in `main` o deployment richiesto.
4. Conservare il backup privato prima di eliminare `.tools/`. Per riavviare: `docker compose -f docker-compose.yml --profile pdf up -d --build`, poi `./bin/pnpm dev`. Migrazione e configurazione PDF locali sono già verificate; non occorrono reset o seed.

**Comportamenti da preservare:** dettaglio Subject senza banner grande, icona/titolo a sinistra e azioni a destra; commenti richiusi inizialmente sotto “Comments” con freccia, bozze mantenute alla chiusura; Save draft mantiene l’editor aperto e usa la stessa pagina nei salvataggi successivi, Publish apre il reader. Guest senza cronologia, preferiti personali per account e temporizzazione login disattivata in development come richiesto.

**Manutenzione:** env consolidato, Meilisearch rimosso dal Compose, `.claude/settings.local.json` tolto dal tracking mantenendo la copia locale. Reader/editor caricati su richiesta: JS iniziale circa 789 kB contro 1.465 kB, wiki differito da circa 632 kB. Restano warning bundle, console API, React Compiler/TanStack Table, Browserslist e `pg`. Registrazione autonoma e driver storage dell’app invariati.

Scelte adottate: dark iniziale e light selezionabile; sezioni inline nel Project; revisioni drawer, diff opzionale; settings secondo task 34; nuove icone Lucide, empty state con icona/testo. Non sono necessari nuovi template Claude Design.

### Toolchain — come i git hook trovano Node

Non c'è più un `node` sul `PATH` di default: Homebrew non lo fornisce e fnm è agganciato alle sole shell interattive via `~/.zshrc`. I git hook girano in una shell non interattiva che non legge `.zshrc`, quindi senza intervento fallirebbero con `husky - command not found`.

Risolto così (2026-09-09):

- **`~/.config/husky/init.sh`** — husky 9 lo carica prima di ogni hook (vedi `.husky/_/h`). Inizializza fnm e applica `.nvmrc`. Sta fuori dal repo perché vale per qualsiasi progetto sulla macchina, e per la stessa ragione non contiene percorsi di questo progetto.
- **`.husky/pre-commit` e `.husky/commit-msg`** ora invocano `./bin/pnpm` invece del `pnpm` globale, che su questa macchina non esiste.

Come rete di sicurezza è stato reinstallato anche il Node di Homebrew (26.8.1) su `/usr/local/bin`. Le precedenze risultanti, verificate:

| Contesto | Node usato |
|---|---|
| Shell interattiva | v22.23.2 (fnm, da `.nvmrc`) |
| Git hook, con `init.sh` | v22.23.2 (fnm) |
| Qualsiasi shell senza fnm | v26.8.1 (Homebrew) |

Nota: su questo Mac Intel x86_64 Homebrew non distribuisce più bottle precompilati, quindi `brew install node` **compila V8 da sorgente**. Da mettere in conto prima di aggiornarlo di nuovo.

Chi clona il repo su una macchina nuova deve ricreare `init.sh` (o avere Node sul `PATH` di sistema): il file non è versionato.

---

## Log delle sessioni

### 2026-12-11 — pgAdmin nel docker compose

- Aggiunto il servizio `pgadmin` (`dpage/pgadmin4`) a `docker-compose.yml`: http://localhost:5050 (solo loopback, porta configurabile con `PGADMIN_PORT`), modalità desktop senza login, volume `pgadmin_data`. Server "GiGaWiki (local)" preregistrato da `docker/pgadmin/servers.json` (host `postgres`, password DB `postgres` da inserire al primo accesso). Container avviato e server importato correttamente.

**Lasciato aperto:** nulla.

### 2026-11-08 — Libreria immagini con ritaglio (IMG01–IMG05)

- Nuova [Fase 7](GIGAWIKI_V2_TASKS.md#fase-7--libreria-immagini): sezione **Images** (`/images`) per caricare, rinominare, ritagliare/ruotare/specchiare/ridimensionare ed eliminare immagini; selettore "Insert image" nell'editor di pagina con schede Library/Upload. Libreria scelta: `react-easy-crop` 6.2.4 (MIT) nel web; nessuna nuova dipendenza API (elaborazione con sharp).
- Le modifiche creano sempre una copia (`parentId`); l'eliminazione di un'immagine usata in pagine risponde 409 con l'elenco e richiede conferma (`force`).
- Decima migrazione `20261108000000_image_library` creata (SQL scritto a mano, client Prisma rigenerato) e **applicata dall'utente** al database locale; non provata su un PostgreSQL temporaneo.
- Verifiche: typecheck/lint/build superati; 372 test API (26 nel file immagini, sharp reale) e 266 web superati se eseguiti per package. Con `turbo typecheck lint test build` in parallelo due test link di `editor-interactions.test.mjs` sono andati in timeout a 5 s (1,3 s da soli); non riprodotto fuori dal carico parallelo.
- Nessuna operazione Git da parte di Claude.
- Correzione dopo prova dell'utente (migrazione applicata): l'upload dalla pagina Images non partiva perché `onUploaded?.(await upload.mutateAsync(file))` non valuta l'argomento quando la callback manca; dal selettore dell'editor funzionava perché la callback c'è. Corretto e coperto da test con e senza callback (web: 268 test). L'utente ha confermato nel browser che il caricamento dalla libreria ora funziona.

**Lasciato aperto:** collaudo manuale (ritaglio 16:9 + rotazione + specchio, inserimento da libreria e "Edit & insert", eliminazione di immagine usata); valutare il timeout del test link sotto carico.

### 2026-11-04 — Migrazione locale per risolvere errore creazione API key

- Causa confermata dal log: Prisma P2021, tabella `public.api_keys` assente. `migrate status` riportava la sola migrazione `20261104000000_external_read_api` in sospeso.
- Creato backup privato in `.tools/backups/20261104-155059-api-keys/database.dump` e verificato il ripristino completo su PostgreSQL 16 temporaneo: 16 tabelle e otto migrazioni preesistenti. Container temporaneo rimosso.
- Applicata la nona migrazione al database locale `gigawiki` su localhost:5434. Stato finale Prisma aggiornato; nessun reset o seed, nessuna modifica al codice applicativo.
- Verificata creazione Prisma di chiave con concessione Project usando i select/helper reali, in transazione annullata: nessuna chiave di prova salvata. Health API 200, processo locale lasciato attivo. Nessuna operazione Git o pubblicazione.

**Lasciato aperto:** prova dell'utente da Settings → API and integrations dopo ricaricamento; rilascio remoto e precedenti collaudi operativi invariati.

### 2026-11-04 — Ripristino raggiungibilità API al login

- Frontend attivo su localhost:5173, API non in ascolto sulla porta 3001: questa condizione causava “Unable to reach the server”. Avviata l’API locale con `./bin/pnpm --filter gigawiki-v2-api dev`, lasciata in esecuzione.
- Verificati health 200, lettura Settings dal database 200, preflight CORS login 204 e login con account sintetico inesistente 401 “Invalid credentials”; nessun accesso a un account reale e nessuna modifica ai contenuti.
- `prisma migrate status` in sola lettura: database dell’app su localhost:5434 con nona migrazione `20261104000000_external_read_api` ancora da applicare. Nessuna migrazione eseguita. Nessuna modifica al codice applicativo o operazione Git.

**Lasciato aperto:** applicare la migrazione delle API key dopo backup, come già indicato nella guida; la raggiungibilità del login è ripristinata. Durante una richiesta diagnostica con body vuoto rilevata anche validazione login incompleta (500 anziché 400), distinta dal problema di connessione e non modificata in questo intervento.

### 2026-11-04 — Implementazione API esterne EXT01–EXT07

- Implementati DTO/schemi condivisi, modelli ApiKey/ApiKeyProject e migrazione `20261104000000_external_read_api`. Segreti casuali da 32 byte, hash SHA-256, prefisso per identificazione e concessioni esplicite ai propri Project.
- Aggiunte gestione chiavi con sessione GiGaWiki e API esterne con autenticazione distinta; selettore paginato dedicato ai propri Project, inclusi quelli sotto antenati privati. Filtri esterni sempre pubblici/pubblicati, senza bypass Admin o dipendenza da ENFORCE_CONTENT_ACCESS; API key respinte sulle API interne. Letture senza tracking.
- Aggiunta Settings → API and integrations per Editor/Admin: creazione, copia iniziale e revoca. Il segreto non entra nelle cache TanStack e viene rimosso alla chiusura/uscita o cambio account.
- Verifiche: nove migrazioni da zero su PostgreSQL 16 temporaneo, 18 integrazioni esterne e 31 esistenti superate; 357 API ordinari e 260 frontend superati (8 nuovi casi). Typecheck/lint/build superati; warning preesistenti conservati. Corretto durante i test il dettaglio pagina per escludere il contenuto sorgente e restituire solo HTML sanificato.
- Contratto allineato al formato errori effettivo `{ error, code, details? }` del normalizzatore esistente; nessuna modifica al wire interno. Aggiornati guida, roadmap, README, documenti test/CI e workflow con nuova suite PostgreSQL.
- Migrazione provata soltanto su database temporaneo; nessuna operazione Git, pubblicazione, CI remota o nuova prova browser/SMTP. La copertura UI è Testing Library/jsdom.

**Lasciato aperto:** attivazione sul database di destinazione dopo backup, riavvio e rilascio gestiti dall'utente; precedenti collaudi operativi invariati. Nessun task EXT di implementazione residuo.

### 2026-11-04 — Task e contratto per le API esterne

- Aggiunta fase EXT01–EXT07 alla roadmap con obiettivi, file previsti, dipendenze, endpoint e verifiche; implementazione marcata non iniziata.
- Creato [EXTERNAL_READ_API.md](EXTERNAL_READ_API.md) con gestione chiavi via sessione GiGaWiki e consultazione dedicata Project → Section → Page, DTO, paginazione, errori, HTML sanificato ed esempio da backend esterno.
- Scelte confermate: chiavi revocabili gestite nelle impostazioni, concessione esplicita dei propri Project, solo pubblici/pubblicati, esclusi restricted/bozze/commenti/revisioni. Nessun bypass Admin; controlli indipendenti da ENFORCE_CONTENT_ACCESS; API key inutilizzabili sulle rotte interne.
- Modificati soltanto i tre documenti; controllo locale di struttura, riferimenti e copertura task. Nessuna esecuzione di test applicativi, migrazioni, operazioni Git o pubblicazione.

**Lasciato aperto:** implementazione EXT01–EXT07 e relative verifiche runtime; collaudi operativi precedenti invariati.

### 2026-11-03 — Toolbar editor compatta e New Page riordinata

- Sostituiti i pulsanti di testo sparsi con gruppi di icone e tooltip. Un select per Paragraph/Heading 1–4 riflette il blocco corrente senza rimuovere il titolo se si sceglie nuovamente lo stesso livello. Menu per allineamento e Insert (citazione, codice, tabella, separatore), link e immagini accessibili direttamente.
- Azioni righe/colonne/cancellazione nel menu Table options, mostrato solo dentro una tabella. Selettore linguaggio soltanto nel codice; preservati selezione, undo/redo, formati, upload/paste/drop, link e fullscreen/Escape. Aggiunto lo stile H4 coerente con gli altri titoli.
- Titolo più leggibile, impostazioni pagina raccolte nel pannello Page settings inizialmente chiuso e area di scrittura più ampia. Salvataggi, autosave, conflitti e permessi conservati.
- Superati 252 test frontend su 33 file, typecheck, lint e build, con soli warning preesistenti. Verifica Chromium su API sintetiche: nuova pagina e modifica, titoli, selezione/link/allineamento, tabella, codice, immagini, fullscreen, impostazioni, Save draft e Publish. Nessun dato reale modificato e nessuna operazione Git. Evidenze private in `.tools/qa/editor-*`.

### 2026-11-03 — Menu Create operativo e sidebar semplificata

- New project e New subject nella Topbar aprono i form reali e navigano alla risorsa creata dopo il salvataggio. New page mantiene la scelta della destinazione. Create nascosto ai Guest, menu Radix con supporto tastiera e modal con i permessi esistenti.
- Creazione progetto globale con scelta Subject obbligatoria, paginazione del selettore, errore recuperabile e messaggio in assenza di Subject. Rimossi dal menu i placeholder From template/Import: queste funzioni non sono implementate e restano da definire.
- Rimossi solo i link globali Projects e Tags dalla sidebar; conservati albero Subject/Project/Section/Page, rotte e accessi contestuali.
- Superati 248 test frontend su 33 file, typecheck, lint e build, con soli warning preesistenti. Chromium reale verifica creazione Subject/Project, destinazione, errore/retry, annullamento, New page, tastiera, permessi Editor/Admin/Guest e mobile a 390 px. API intercettate con dati sintetici, nessuna scrittura ai dati reali; evidenze private in `.tools/qa/create-*`. Nessuna operazione Git.

### 2026-11-03 — Posizione e visibilità del menu pagina

- Menu spostato all’estrema destra della riga del titolo, con tendina allineata al bordo destro. Tre puntini verticali da 24 px, tratto più marcato e area cliccabile da 44 px.
- Verifiche: test reader/menu, lint dei file modificati e build frontend.

### 2026-11-03 — Reader pulito e azioni nel menu a tre puntini

- Raccolte modifica, cronologia, tag, preferito, export PDF e cancellazione nel menu accanto al titolo. Rimossi toolbar e pannello metadati inline: autore e contenuto seguono il titolo. Permessi conservati, cancellazione con conferma ed errori PDF/preferiti visibili tramite toast dopo la chiusura del menu.
- Tag pagina spostati in modal con suggerimenti, normalizzazione, blocco duplicati e limite di dieci; rinomina e rimozione conservano i controlli autore/Admin. Catalogo invalidato anche dopo aggiunta/rimozione tag pagina.
- Navigazione sotto il contenuto e prima dei commenti: precedente a sinistra, successiva a destra anche quando è l’unico link disponibile.
- Corretto un problema rilevato dai nuovi test: la risposta di un preferito avviato prima del cambio account non può aggiornare la cache del nuovo utente.
- Superati 239 test frontend su 32 file, typecheck, lint e build; restano i warning preesistenti. Chromium reale su frontend compilato con API sintetiche verifica desktop/mobile 390 px, menu e permessi dei tre ruoli, ciclo tag, preferiti, cronologia/anteprima, PDF con errore e download, annullamento/conferma eliminazione e posizioni dei link. Evidenze private in `.tools/qa/reader-*`; nessun dato reale modificato e nessuna operazione Git.

### 2026-11-03 — Allineamento riquadri Project e raggruppamento azioni

- Azioni progetto raggruppate nell’ordine Edit/Delete, seguite da Add tags; il bottone tag non si interpone più tra le due azioni del progetto.
- Nome, descrizione e visibilità della sezione selezionata spostati nel riquadro sinistro. Il riquadro destro contiene intestazione Pages/New page e lista pagine nello stesso bordo: i due riquadri e le intestazioni partono allineati.
- Typecheck, lint del file, build e 11 test mirati superati. Chromium verifica ordine pulsanti, coordinate dei bordi/intestazioni, navigazione sezioni, modal tag e layout mobile su dati sintetici. Nessun dato dell’app o operazione Git coinvolti.

### 2026-11-03 — Dettaglio Project: tag nel modal e azioni sezioni raccolte

- Rimosso il form tag inline dal dettaglio progetto. “Add tags” accanto a “Edit project” apre un modal per più nomi separati da virgole/righe; normalizzazione, deduplica e limite 10/50 caratteri. In caso di errore parziale il form conserva solo i nomi non salvati, evitando duplicati al retry; catalogo tag invalidato dopo gli aggiornamenti.
- Rimossi i pannelli preferiti/commenti del Project e della Section selezionata. Le API e i dati preesistenti sono conservati; i commenti restano nel reader delle pagine.
- Riquadro Sections con soli titoli selezionabili, senza conteggi, frecce di riordino o drag handle. Aggiunta/modifica/cancellazione sono icone nell’intestazione dello stesso riquadro, con tooltip soltanto in hover e nomi accessibili. Modifica/cancellazione agiscono sulla selezione corrente; il riquadro destro mostra le sue pagine e la creazione pagina. Eliminando la selezione, URL e pagine passano a una sezione rimasta.
- Superati 233 test frontend su 31 file, typecheck, lint e build. Chromium su frontend compilato e API sintetiche: layout, selezione/URL/pagine, tooltip hover-only, modal multiplo, creazione/cancellazione sezioni, permessi Guest e mobile a 390 px verificati. Evidenze private in `.tools/qa/project-detail-*`; nessun contenuto reale modificato, nessuna operazione Git.

**Scelta da preservare:** la semplificazione della UI Project/Section richiesta durante il collaudo prevale sui vecchi riferimenti a pannelli social e riordino visibile nel Project.

### 2026-11-03 — Sidebar riapribile e Dashboard limitata alle pagine

- Sistemato il pulsante di espansione: nella sidebar da 52 px rimane visibile sotto il logo; anche il menu della Topbar alterna chiusura/apertura su desktop e mantiene il drawer su mobile.
- Menu profilo della sidebar migrato al dropdown condiviso con portal, z-index 50 e posizionamento laterale quando chiusa: non viene più tagliato dall’overflow né coperto dalla pagina; Escape, focus e navigazione tastiera gestiti dalla primitiva condivisa.
- Dashboard: visite recenti e più visitate, elenco preferiti, totale e contatore nel saluto mostrano soltanto pagine. Nuovo filtro API `resource=page`, applicato prima di ordinamento/paginazione e conteggio, con cache distinta. I dati esistenti non sono cancellati; il catalogo completo dei preferiti e i controlli dei contenitori restano fuori da questa modifica alla Dashboard.
- Verifica Chromium su frontend compilato con risposte API sintetiche: chiusura/riapertura, pulsante Topbar, menu fuori dal contenitore e sopra la pagina verificato con hit-test, drawer/menu mobile e query limitate alle pagine superati. Nessun account o contenuto reale utilizzato.
- Regressione PostgreSQL: sette pagine insieme a Project/Section più recenti e più visitati; entrambe le classifiche e i preferiti conservano pagina, limite, totali e isolamento account corretti. Superati 357 test API, 228 frontend e 31 PostgreSQL, typecheck/lint e build; dettagli nei log locali `gigawiki-v2-navigation-*` in `/tmp`.

**Ambito:** questi interventi riguardano sidebar e Dashboard richiesti durante il collaudo. App locale conservata in esecuzione; nessuna migrazione, scrittura ai dati dell’app o operazione Git.

### 2026-11-03 — Attivazione locale, collaudi e correzioni

- Verificate otto migrazioni già applicate e relativi checksum; Prisma rigenerato. Backup privato ripristinato su PostgreSQL temporaneo, con confronto identico delle 16 tabelle. Nessuna nuova migrazione applicata, nessun reset/seed o modifica ai contenuti dell’app.
- Configurato il segreto PDF locale. Aggiunto gateway Nginx su loopback perché il renderer su rete Docker interna non pubblicava la porta verso l’API sul Mac; Chromium rimane soltanto sulla rete interna. CI aggiornata con smoke HTTP host, autenticazione, validazione e PDF reale.
- Corretti il blocco alla riapertura delle tabelle serializzate da Tiptap e la conservazione delle colonne nel PDF; regressioni su editor reale e sanitizzazione. Corretti Dashboard/Topbar a 390 px, ricerca e logout da tastiera.
- Collegato il benvenuto dopo conferma email: aggiornamento condizionale per evitare duplicati, link login completo, conferma mantenuta anche con coda indisponibile. Test per concorrenza/cambio email e coda fallita.
- Superati 354 test API, 226 frontend, 3 renderer e 30 PostgreSQL; typecheck/lint/build verificati. Chromium reale, autosave a 30 secondi, conflitto 409, upload/PDF, gestione account e flussi email SMTP su Mailpit descritti nel [rapporto](V2_VALIDATION_2026-11-03.md). SMTP dell’app autenticato senza invii; MinIO verificato con un solo oggetto sintetico poi rimosso.
- `.tools/` esclusa anche dal contesto Docker per tenere fuori backup, credenziali e fixture. Rimosso il download superfluo del frontend Dockerfile esterno, che andava in timeout; gli stadi applicativi sono conservati. Build API e smoke runtime con shared/Prisma, immagine persistente ed export Guest PDF superati. Rimossi i container e servizi di prova; app e renderer lasciati attivi.

**Aperto:** sottocasi manuali del rapporto, consegna email esterna e CI del candidato che l’utente sceglierà. Nessun comando Git, commit, push, merge o deployment eseguito.

### 2026-10-16 — Implementazione incrementi V1/V2 senza import

- Applicate le scelte del piano: PDF per lettori autorizzati con renderer separato, cestino solo ripristino, tag Subject/catalogo/rinomina, commenti configurabili, navigazione e preferiti completi, descrizioni e editor formattati, visite/contributi, account temporanei e audit immagini read-only. Revisioni conservate; nessun import V1, purge o sorgente HTML.
- Nuovi pacchetti `wiki-content` e `gigawiki-pdf`; migrazione additiva `20261016000000_v1_feature_parity`. Configurazione/contratti/comandi in [V1_FEATURE_IMPLEMENTATION.md](V1_FEATURE_IMPLEMENTATION.md). Non applicata al database dell'app; nessuna modifica alla sua policy o ai suoi dati.
- Aggiunti test per contenuti, PDF, audit immagini, UI e flussi HTTP PostgreSQL con challenge password/ruoli/restore/privacy. Controlli locali superati: typecheck/lint/build, 350 test API, 225 frontend, 3 renderer e 30 PostgreSQL (8 API, 9 parità, 3 Settings, 10 incrementi), con otto migrazioni da zero. Smoke Docker con API/Redis/PostgreSQL/Chromium isolati: challenge/cambio/login Guest, upload PNG convertito WebP, PDF Guest con asset registrato e audit BullMQ completati; PDF valido di 16.199 byte. Nessun invio email.
- Guida manuale estesa a B19–B26; browser/email restano aperti e non sono dichiarati superati.

- Pubblicato su `dev` nel commit `30c09c5143bf0413edbe227e9727823257f033f5`; [CI 38882985629](https://github.com/gigapin/gigawiki-v2/actions/runs/38882985629) conclusa con quality, test-api, test-web, test-pdf e build tutti verdi sul medesimo SHA. Container/rete temporanei rimossi. Il successivo commit documentale richiede il proprio controllo CI.

**Aperto:** applicazione ottava migrazione e configurazione renderer nell'ambiente dell'app prima dei nuovi collaudi manuali. Nessuna migrazione dati V1 o modifica distruttiva autorizzata da questo incremento.


### 2026-10-16 — Confronto codice V1/V2 e riferimento per PDF/feature mancanti

- Analizzato in sola lettura `/Users/pino/Projects/GiGaWiki`, revisione `0a1a08d`, contro V2 `47cee08`: rotte effettive, controller, viste, servizi, migrazioni, modelli e test di riferimento. V1 non avviata; nessuna lettura di database applicativi o trasferimento file.
- Creato `V1_V2_FEATURE_COMPARISON.md`: inventario funzionale, backlog R01–R15, requisiti di migrazione M01–M03, decisioni D01–D06, dipendenze e criteri di accettazione. Distinte funzionalità effettive, differenze concordate, proposte ed elementi V1 incompleti.
- PDF V1 confermato: Dompdf, singola pagina, download sincrono; rotta usa il servizio con filtro sull'ultimo modificatore. Documentata proposta V2 senza quel vincolo, con policy gerarchica, renderer isolato e spike Docker prima dell'integrazione.
- Evidenziati cestino Page/restore, tag Subject/catalogo, descrizioni rich text, precedente/successiva e preferiti completi; verificati bcrypt V1 contro Argon2 V2, HTML Summernote, mapping ID/polimorfismi/revisioni/asset e limiti di import. Non replicare cleanup immagini, autorizzazioni/API pubbliche incoerenti o promesse UI V1 non implementate.
- Collegato il nuovo riferimento da audit storico, rapporto F01–F14 e checklist. Verifiche di questa sessione limitate a documenti/riferimenti; nessun nuovo test applicativo necessario, nessuna modifica funzionale o invio email.

**Aperto:** prioritizzare gli incrementi desiderati; dati/configurazione V1 reale e prove runtime restano da acquisire se si procede all'import. Collaudi browser/email V2 ancora aperti. Nessuna nuova feature, import o modifica delle policy implementata in questo audit.

### 2026-10-16 — Chiusura V2: base verificata e collaudo guidato

- Confermati con l'utente: collaudo manuale guidato e traguardo su `dev`, senza E2E aggiuntivi, merge in `main` o deployment. Import V1/password, PDF e revisione grafica esclusi.
- Allineato lo stato a `f6be5ca`, già sul remoto e verde nei quattro job CI (run 38570737573). Corrette istruzioni obsolete Settings/Contributing su migrazioni, database di test, logo e servizi Compose; audit originali conservati come storici.
- Verifica locale: 343 test API ordinari, 218 frontend, lint/typecheck/build superati; sette migrazioni da zero e 20 integrazioni superate su PostgreSQL 16 temporaneo isolato. Nessuna modifica funzionale necessaria sulla base degli esiti automatici.
- Preparata guida manuale B01–B18 ed E01–E05: prerequisiti, ruoli, fixture, risultati attesi, registro esiti e pulizia. Browser e invii a cura dell'utente, non dichiarati superati. Nessuna scrittura sul database dell'app, variazione della policy o revoca massiva; nessuna email inviata.
- Pubblicato su `dev` il commit documentale `b6721e9`; CI verificata verde nei quattro job sullo stesso SHA ([run 38873305042](https://github.com/gigapin/gigawiki-v2/actions/runs/38873305042)). Container PostgreSQL temporaneo rimosso. Anche la registrazione di questo esito richiede CI dopo la pubblicazione.

**Aperto:** eseguire collaudi manuali, correggere eventuali difetti con regressioni e ricollaudo, confermare i quattro job sul candidato finale. La V2 non è dichiarata chiusa. Pubblicazione e CI di questo aggiornamento documentale registrate nella checklist.

### 2026-10-14 — Attivazione permessi e revoca sessioni confermate

- Dopo il sì esplicito dell’utente, impostato ENFORCE_CONTENT_ACCESS=true nel .env locale mantenendo proprietà e visibilità. API non in esecuzione durante il cambio.
- Backup aggiornato in `/tmp/gigawiki-v2-policy-activation.bXEL9x/database.dump`, verificato con pg_restore --list e ripristino integrale su PostgreSQL temporaneo poi rimosso.
- Eseguito sessions:invalidate: authVersion incrementato sui quattro account e zero refresh token residui. Cambia anche updatedAt degli account per automatismo Prisma; nessuna modifica agli altri dati, verificata con confronto completo contro il backup.
- Verificato token precedente valido → 401, JWT aggiornato → 200; filtri Guest e liste API senza bozze. Report privato `/tmp/gigawiki-v2-policy-activation.bXEL9x/verification.json`.
- Avviati API/web con ./bin/pnpm dev. Verifica HTTP runtime: health/web 200, vecchia sessione e contenuti anonimi 401. Restano login/cache e matrice browser, consegna email e CI dopo commit/push. Nessun commit, push o email eseguito dall’assistente.


### 2026-10-14 — Chiusura V2: manutenzione e verifiche operative

- Verificato commit af7e030 e database app: tutti gli interventi post-audit già committati e sette migrazioni già applicate. Corretto lo stato precedente che li indicava nel working tree e con migrazione pendente.
- Eliminato re-export env inutilizzato, aggiornate istruzioni; Meilisearch rimosso dal Compose conservando i dati. File locale Claude rimosso dall’indice, copia locale conservata e già ignorata.
- Reader/editor caricati su richiesta; aggiunti quattro test di apertura diretta/navigazione. JS iniziale complessivo circa 789 kB invece di 1.465 kB, inclusi preload; chunk wiki circa 632 kB differito.
- Superati 343 API ordinari, 20 PostgreSQL su database temporaneo con sette migrazioni da zero e 218 frontend; lint/typecheck/build verdi. Build Docker e smoke health/shared/Prisma/storage dopo riavvio superati; upload/lettura/cancellazione MinIO reali e autenticazione SMTP riusciti senza inviare messaggi.
- CI af7e030 verificata verde, run 38559849609; documentazione test/CI e checklist V2 aggiornate. Backup app `/tmp/gigawiki-v2-pre-policy.RgI6C5/database.dump`, verificato con pg_restore --list. Container e volume temporanei dei test rimossi.

**Aperto:** conferma accessi prima di attivare policy/revocare sessioni, browser e consegna email a cura dell’utente, CI dopo commit/push delle modifiche locali. Nessuna scrittura al database dell’app, modifica proprietà/visibilità, attivazione policy, revoca sessioni, email, commit o push dell’assistente. Import V1/PDF e grafica rinviati.

### 2026-10-13 — Implementazione del piano post-audit

- Implementati gli interventi F01–F14, con policy condivise sui contenuti e successi API compatibili. Attività, revisioni e salvataggi atomici; conflitti con expectedRevision e preservazione delle bozze.
- Completati feed/statistiche Dashboard, commenti/tag/preferiti Project/Section, albero Section, ricerca per Project, selector/spostamento Subject e toolbar/proprietà/restricted.
- Logo UI/email, storage locale persistente con driver per asset e controlli traversal/symlink, refresh limitato/configurabile. Migrazione nuova preparata e verificata su PostgreSQL temporaneo.
- Verifiche: 343 API ordinari + 20 PostgreSQL + 214 frontend; typecheck/lint/build verdi, build Docker e smoke test runtime superati. Audit app solo lettura: 3 pagine interessate dalla policy. Report e istruzioni in PARITY_IMPLEMENTATION.md.

**Lasciato operativo:** migrazione e attivazione policy sul database dell’app, browser a cura dell’utente, SMTP/S3 reali, CI dopo push. Nessuna migrazione dell’app, revoca sessioni, attivazione privacy, commit o push eseguiti. Import/PDF e parità V1 rimangono fuori dall’incremento senza codice originale.


### 2026-10-13 — Audit conformità V2 e parità V1

- Confrontati tutti i 40 task e il tech stack con rotte registrate, codice web/shared/API, schema e test. Rapporto completo in V2_PARITY_AUDIT.md.
- Rilevate lacune: logger attività non richiamato, Dashboard su endpoint globale Admin e statistiche incomplete, UI risorse Project/Section parziale, sidebar senza Section, contratto API/schema divergente, includeDeleted assente e toolbar incompleta. Riaperti 10 task: il precedente 40/40 era un conteggio delle milestone, non piena conformità.
- Documentati anche policy di visibilità/restricted da definire, asset/logo/driver locale, snapshot non atomici, import V1 non verificato e PDF citato soltanto nel tech stack.
- V1 non presente nella workspace: richiesto riferimento al repository/percorso. Nessuna regressione V1 dichiarata senza prova; differenze approvate preservate.
- Solo audit statico e documentazione; nessun test browser, migrazione, scrittura database o modifica applicativa.


### 2026-10-13 — Task 40 completato: protezione main

- L’utente conferma che lavora da solo e non vuole revisori esterni.
- Applicata protezione main: PR obbligatoria, quality/test-api/test-web/build richiesti, branch aggiornato, conversazioni risolte, applicazione agli Admin, force push ed eliminazione disabilitati, zero approvazioni esterne.
- Riletta la configurazione dall’API GitHub: tutti i requisiti confermati. CONTRIBUTING, README e documentazione repository aggiornati; roadmap 40/40 completata con gli scostamenti documentati.
- Nessun push, merge o commit creato dall’assistente; verifiche browser/SMTP/storage residue come documentato.


### 2026-10-13 — Task 40: CONTRIBUTING e audit repository

- Aggiunto CONTRIBUTING: branch feat/fix/chore da dev, PR verso dev e release dev → main, Conventional Commits, setup Node/pnpm/Compose, migrazioni/seed e checklist.
- Corretto README obsoleto: URL reale, React 19, .env alla root, wrapper pnpm, Compose infrastruttura senza override API, migrate deploy al posto di migrate dev nel setup.
- Audit GitHub: repo pubblico, main default, dev presente, unico collaboratore gigapin Admin, main senza protezione classica/ruleset. Conservate visibilità e nomi dei branch esistenti.
- Preparata protezione main con PR, quality/test-api/test-web/build richiesti, branch aggiornato, conversazioni risolte, niente bypass Admin/force push/eliminazione. Scelta approvazioni chiesta all’utente: una review esterna con l’unico collaboratore bloccherebbe i merge.
- Verificata run GitHub 38378305259: quality, test-api, test-web e build tutti superati. Controllati link locali, formattazione e diff. Nessun test applicativo aggiuntivo necessario per modifiche documentali. Protezione ancora da applicare; nessun push/merge/commit creato.


### 2026-10-13 — Task 39: GitHub Actions CI

- Aggiunto workflow push/PR main/dev e avvio manuale: quality, test-api, test-web e build dipendente; artifact web-dist, cache pnpm/Turbo, timeout, permessi sola lettura e cancellazione run superate.
- Setup condiviso con Node .nvmrc, pnpm packageManager, frozen lockfile e generazione Prisma. Aggiunti lint API/shared e typecheck web; VITE_API_URL incluso nella chiave build Turbo.
- Verificati lint/typecheck di tutti i pacchetti, build API/web, 200 test web. Su PostgreSQL 16 temporaneo: tutte le 6 migrazioni da zero e **334 test API superati**, incluse le 11 integrazioni. Database dell’app non usato. Container temporaneo rimosso dopo i test.
- Documentazione in CI.md. Prima esecuzione remota al push; nessun push, commit o modifica alla branch protection effettuati. Restano i warning preesistenti.
- Task 39 implementato; prossimo intervento task 40 CONTRIBUTING/protezione main.


### 2026-10-13 — Editor: eliminazione righe e colonne

- Aggiunti Remove row e Remove column alla toolbar quando il cursore è in una tabella; agiscono sulla riga/colonna della cella selezionata e rispettano il blocco del salvataggio/upload.
- Due test sul vero Tiptap verificano dimensioni residue, callback HTML e annullamento. Tutti i 200 test frontend superati; build e lint superati con warning preesistenti.


### 2026-10-13 — Sidebar: rimozione delle voci senza destinazione

- Su richiesta dell’utente, rimossi Search, Favorites, Recent, Inbox e la sezione Spaces (Drafts, Shared with me, Tags), privi di pagine dedicate. Preferiti e visite recenti rimangono nella Dashboard; ricerca disponibile dalla topbar.
- Aggiunto link Dashboard; Subjects e le icone Subject della sidebar ridotta sono link reali alle pagine esistenti. Rimossa la query contatore preferiti usata solo dalla voce eliminata.
- Lint e build frontend superati, con warning preesistenti. La revisione del design della sidebar è rimandata come richiesto; il prossimo incremento della roadmap resta CI.


### 2026-10-13 — Task 37: componenti frontend e Tiptap reale

- Verificata la copertura richiesta di Login e CommentSection: validazione, 401, sessione/redirect, rendering, inserimento ottimistico e permessi di eliminazione (Admin può eliminare altri commenti come previsto dall’app).
- Aggiunti 5 test al vero PageEditor/PageContent: HTML iniziale senza modifica artificiale, digitazione con callback HTML, undo/redo, blocco e ripresa, reader non modificabile senza toolbar.
- Corretto `setEditable`: il cambio di stato non emette più `onChange` a contenuto invariato. Il test verifica anche il primo montaggio.
- **198/198 test frontend su 27 file superati**, lint e build superati. Restano i warning preesistenti bundle e React Compiler/TanStack Table; jsdom segnala navigazione documentale non implementata in una prova esistente, senza errori non gestiti.
- Conservato il layout esistente `tests/*.test.mjs`, con Testing Library/jsdom e provider QueryClient; non spostati i test in `src/__tests__` né sostituiti i mock router esistenti. Le interazioni Tiptap usano l’editor reale; simulati solo layout jsdom e trasporto HTTP. Browser a carico dell’utente.
- Task 37 completato. Prossimo incremento: task 39 CI. Nessuna migrazione o dipendenza aggiuntiva, nessun commit creato dall’assistente.


### 2026-10-13 — Task 36: integrazioni PostgreSQL

- L’utente prende in carico le verifiche browser; nessuna dipendenza browser aggiunta.
- Aggiunta `test:integration:db`: autenticazione/hash reali, refresh e logout, scadenza/revoca, registrazione e policy, recupero password, revisioni/ripristino, ricerca full-text, soft delete e permessi letti dal DB.
- **8/8 test superati sul database dell’app**; fixture casuali in transazioni annullate e verifica esterna dell’assenza dei dati temporanei. Nessun truncate, migrazione o modifica alle impostazioni dell’app.
- **323 test API ordinari**, typecheck API e lint della nuova suite superati. Le 11 prove DB sono saltate dal comando standard e richiedono i comandi dedicati. Warning `pg` concorrente non bloccante.
- Redis/email mockati; migrazioni e concorrenza fra commit fuori dalla copertura. Istruzioni in `DATABASE_TESTS.md`. Nessun commit creato dall’assistente.


### 2026-10-13 — Verifica Settings dopo la migrazione

- L’utente conferma completati migrazione, generazione client e riavvio API. Rieseguita `test:settings:db` sul database dell’app: **3/3 test superati**, tutte le scritture di prova annullate.
- Warning non bloccante `pg`: query concorrenti sul medesimo client deprecate in vista di pg 9. Nessuna modifica al database applicata dall’assistente.

**Lasciato aperto:** prove browser/SMTP/storage, integrazioni PostgreSQL aggiuntive e CI.

### 2026-10-13 — Task 35: hook API e cache uniformi

- Spostate le richieste di login/logout, ricerca, navigazione, dashboard, Subject/Project, reader/editor e profilo nei moduli `src/api`. Aggiunti hook CRUD mancanti, upload immagini e adapter per menzioni; bootstrap e interceptor condividono un trasporto sessione senza dipendenze circolari.
- Factory delle query key condivise, con filtri/paginazione e prefissi compatibili. Corretto il conflitto tra conteggio Subject della dashboard e liste Sidebar/Subjects. Le mutazioni centralizzano aggiornamenti/invalidazioni; cache personali e rollback commenti conservati.
- Ricerca con debounce 300 ms, `AbortSignal`, risultati precedenti nascosti durante nuova digitazione ed errore con retry. Settings aggiornano cache pubblica/admin e branding senza perdere gli altri valori. Login tardivo non sostituisce un account cambiato nel frattempo.
- Preservati Save draft, Publish, autosave a 30 secondi, permessi revisioni e salvataggio parziale del profilo quando l’avatar fallisce. ESLint vieta import del client HTTP e definizioni `useQuery`/`useMutation` fuori dai moduli API nei consumatori.
- Aggiunti 19 test comportamentali per login, cache, CRUD, cambio sessione e ricerca; adattati i test autosave/editor agli hook reali con trasporto mockato. Totali: 193 frontend, 323 API; build/lint frontend e typecheck API/shared superati.
- Eseguita `test:settings:db` sul database dell’app su richiesta dell’utente: tre test fermati da `users.authVersion` mancante. Tutte le transazioni annullate; nessun truncate, migrazione o reset. L’applicazione della migrazione resta all’utente come concordato.
- README frontend aggiornato e vecchio report API marcato come storico: la ricerca attuale usa PostgreSQL, non Meilisearch.

**Lasciato aperto:** applicazione migrazione e riesecuzione test Settings, verifiche browser/SMTP/storage, integrazioni PostgreSQL aggiuntive, CI e CONTRIBUTING/protezione main. Nessun commit creato dall’assistente.

### 2026-10-11 — Task 34: password, Appearance e amministrazione

- Completate Settings con Password, Appearance light/dark locale, Users Admin (TanStack Table, ricerca/paginazione/ruoli), Invites elenco/reinvio/cancellazione e App Settings con salvataggi indipendenti. Hook tipizzati, errori/retry, conferme e cache aggiornate.
- Password corrente verificata con Argon2, nuova di 8–128 caratteri. Cambio/reset incrementano authVersion e revocano tutte le sessioni; il cambio chiude anche quella corrente. Autenticazione verifica account/versione/ruolo sul DB, con effetto immediato delle modifiche ruolo. Transazioni proteggono emissione/rotazione refresh e ultimo Admin.
- Eliminazione concordata: rimuovere pagine create e contributi propri, conservando pagine create da altri. Anteprima con fingerprint e nuova conferma se i dati cambiano; trasferimento di contenitori/riferimenti all’Admin, risposte altrui promosse a radici, immagini e inviti conservati. Nessuna cancellazione del proprio account; operazione atomica Serializable con retry.
- Inviti: token ruotato e scadenza sette giorni al reinvio, accettazione verifica token corrente, errori di accodamento recuperabili. Possibile invitare di nuovo un account eliminato. Settings validano valori; DEFAULT_USER_ROLE si applica alle nuove registrazioni, SITE_NAME a UI/titolo/template/oggetto/nome mittente email.
- Migrazione `20261011000000_user_auth_version/migration.sql` scritta e Prisma Client generato. **Applicazione lasciata all’utente su sua richiesta; necessaria prima di usare il backend aggiornato.** Istruzioni in [SETTINGS.md](./SETTINGS.md), incluso allineamento Prisma dopo SQL manuale.
- Verifiche: 174 test frontend, 323 API; suite PostgreSQL di 3 test opzionale non eseguita. La suite usa il database configurato dell’app come richiesto, crea solo fixture temporanee e annulla tutte le scritture, senza truncate. Build/lint frontend e typecheck API verificati.

**Lasciato aperto:** applicazione migrazione dall’utente, prova browser/SMTP e `test:settings:db` dopo la migrazione. Task 34 implementato; task 35 prossimo. Nessun commit creato dall’assistente; warning bundle preesistente.


### 2026-10-11 — Task 34: SettingsLayout e profilo

- Layout Settings autenticato con Profile e Invites solo Admin; `/settings` apre il profilo. Collegati Profile/Settings nei menu Topbar e Sidebar, che mostrano anche l’avatar aggiornato.
- Profilo nome/email con validazione e avatar con anteprima, limiti formato/10 MB, salvataggio e retry. Sessione e cache aggiornate dopo ogni salvataggio riuscito; se l’avatar fallisce, il profilo resta salvato e la selezione è conservata.
- PATCH utenti normalizza/valida email, gestisce duplicati e richiede riverifica solo quando cambia. Invio fallito restituisce il profilo salvato con avviso e possibilità di reinvio. Token nuovi legati a ID e indirizzo email; i vecchi token nel formato solo ID richiedono un reinvio.
- Upload avatar funzionante anche per Guest: conversione WebP 200×200, storage e relazione nella risposta. Pulizia del nuovo asset se il collegamento fallisce; avatar precedenti conservati per eventuali riferimenti esistenti.
- Verifiche: 158 test frontend, 295 API, build/lint frontend e typecheck API superati. Test avatar con immagine reale e storage mockato; token di un indirizzo precedente respinto.

**Lasciato aperto:** task 34 parziale: password, Appearance, utenti Admin, elenco/reinvio/cancellazione inviti e App Settings. Prove browser/SMTP/storage reali non eseguite. Nessun commit creato dall’assistente; warning bundle invariato.

### 2026-10-09 — Chiusura sessione e consegna per la ripresa

- Aggiornati stato e conteggi dei test, correggendo le vecchie note dei task 36/37.
- Registrati gli ultimi ritocchi UI: Subject compatto con azioni a destra e commenti richiudibili con etichetta piccola/freccia, conservando le bozze.
- Riepilogati i sei task ancora aperti e il significato dei test su database reale: PostgreSQL dedicato ai test, separato dai dati dell’app.
- Prossimo intervento: task 34, layout Settings e profilo nome/email/avatar. Modifiche non committate dall’assistente; mantenere il lavoro presente nel working tree.


### 2026-10-09 — Correzione Save draft nell’editor pagine

- Save draft mantiene l’editor aperto; una nuova bozza passa al proprio URL di modifica, mentre rinomina e salvataggi successivi utilizzano lo slug restituito dall’API. Publish continua ad aprire il reader.
- La guardia di uscita riconosce il salvataggio riuscito prima della navigazione, anche quando il router usa un callback precedente all’aggiornamento React. Errori mantengono contenuto e protezione delle modifiche.
- Verifiche: 154 test frontend superati, inclusi creazione/aggiornamento bozza, autosave successivo con stato draft, errore/retry e guardia durante la navigazione. Build e lint superati; resta la prova browser reale.


### 2026-10-09 — Task 30: CRUD Subject e cover Subject/Project

- Form Subject condiviso per creazione/modifica; azioni nella pagina dettaglio per proprietario/Admin, eliminazione con conferma riservata ad Admin. Cache e navigazione aggiornate dopo modifica o eliminazione.
- Cover nei form Subject e Project: anteprima, scelta file o drag/drop, validazione formato e limite 10 MB, sostituzione e rimozione. Upload COVER al salvataggio; retry della risorsa riutilizza l’immagine già caricata. Le cover compaiono nelle card e nei dettagli.
- API Subject/Project: relazione immagine nelle risposte, `imageId` nullable, validazione campi e slug univoco quando cambia il nome; il nome invariato conserva lo slug.
- Verifiche: 149 test frontend e 288 API superati; build/lint frontend e typecheck API superati. Coperti permessi, conferma eliminazione, errori/retry, upload differito e rimozione cover.

**Lasciato aperto:** prova browser e storage/DB reali. Rimuovere una cover scollega l’immagine senza eliminare asset potenzialmente condivisi; un upload riuscito seguito da salvataggio fallito può lasciare un asset non collegato. Warning bundle invariato. Prossimo incremento: profilo utente nelle Settings (task 34).


### 2026-10-09 — Recently visited nella Dashboard

- Completato task 29: sezione con le sei visite più recenti, card pagina/progetto/sezione, data relativa e link alla sezione selezionata. Caricamento, stato vuoto ed errore con retry; query personale con ID utente e aggiornamento al ritorno in Dashboard.
- Nuovo GET autenticato `/api/v2/views`, paginazione `page/limit`, ordinamento `lastSeenAt` decrescente con spareggio stabile. Il richiedente determina l’utente anche in presenza di `userId` arbitrario; risorse eliminate e contenitori eliminati esclusi, nessun contenuto wiki o profilo altrui nella risposta.
- Selezione sezione registrata alla lettura della sua lista pagine. Persistenza visite pagina/progetto attesa prima della risposta; riapertura delle risorse già in cache aggiorna la visita.
- Verifiche: 138 test frontend e 282 API, build/lint frontend e typecheck API superati. Test su tre destinazioni, errori/retry, cambio account, aggiornamento al ritorno, paginazione/filtro eliminati, scoping API e registrazione visita sezione.

**Lasciato aperto:** prova browser reale e verifica query su DB reale (test API mockati). Prossimo incremento: CRUD Subject/upload cover (task 30). Warning bundle invariato.


### 2026-10-09 — Sessione persistente per test locali

- `NODE_ENV=development`: JWT di accesso senza scadenza, refresh persistente con data lontana e controllo scadenza disattivato solo in sviluppo. Revoca/logout e verifica dell’utente restano attivi. Cookie HttpOnly conservato per ripristinare la sessione al reload e alla riapertura del browser.
- `production` e `test`: durata JWT configurata e refresh a 30 giorni invariati; cookie Secure in produzione. Nessun nuovo parametro richiesto: `.env` locale già impostato a development, `.env.example` documentato.
- Verifiche: 273 test API su 18 file e typecheck superati. Nuovi test su JWT nei tre ambienti, cookie persistente locale, scadenze/Secure produzione e recupero di vecchi refresh locali. Frontend invariato (ultima verifica: 133 test).

**Lasciato aperto:** conferma browser della persistenza locale. La nuova durata cookie viene emessa al prossimo login/refresh; un cookie già rimosso dal browser richiede un login iniziale.


### 2026-10-09 — Contatori preferiti personali e token al cambio login

- Corretto un secondo punto: il pulsante pagina mostrava `_count.favorites` globale, anche quando l’utente non aveva salvato la pagina. Rimosso il numero dal toggle; conteggi favorites di dettaglio pagina/progetto filtrati per richiedente, cache toggle impostata a 0/1 per lo stato personale.
- Il client axios conserva l’Authorization esplicita: il GET me dopo un nuovo login non può essere sovrascritto dal token del precedente account ancora nello store. Le richieste ordinarie continuano a usare il token corrente.
- Verifiche: 133 test frontend e 266 API, build/lint frontend e typecheck API. Test con conteggio altrui 99 e stato personale false, filtro API del conteggio e nuovo token con precedente account nello store.

**Lasciato aperto:** conferma nel browser del punto segnalato dall’utente (Dashboard/sidebar/pulsante pagina).


### 2026-10-09 — Permessi cronologia e isolamento cache per account

- Reader: View history visibile solo Editor/Admin; drawer non montato per Guest, senza richieste revisioni. API lista/dettaglio/ripristino revisioni riservate a Editor/Admin.
- Preferiti: API già filtrata per `req.user.id`; corretta la cache frontend che riusava chiavi globali dopo logout/login. Hook `useFavorites` con ID utente e paginazione nelle chiavi, richieste annullabili, adottato in Dashboard e Sidebar.
- Cache applicativa cancellata al cambio account, logout o cambio ruolo, mantenuta al solo rinnovo token dello stesso account. Risposte tardive del toggle preferito ignorate dopo cambio utente; anche il dettaglio pagina personalizzato viene rimosso.
- Verifiche: 130 test frontend e 266 API, build/lint frontend e typecheck API superati. Test per cambio account, logout, cambio ruolo, rinnovo token, risposta tardiva, filtro API Guest e rifiuto cronologia Guest.

**Lasciato aperto:** prova browser reale con passaggio Admin/Editor → logout → Guest. Prossimo incremento roadmap invariato.


### 2026-10-09 — Nome scelto dall’utente invitato

- Rimosso nome dal form Admin e dal contratto shared/API di creazione inviti: si inviano solo email e ruolo. Il nome continua a essere richiesto nel form di accettazione e viene usato per creare account e slug.
- Email invito con saluto generico; job senza nome del destinatario. Per compatibilità con la colonna obbligatoria già esistente, il record invito conserva `name` vuoto; non occorre migrazione e gli inviti già creati restano validi.
- Verifiche: 124 test frontend e 263 API, build/lint frontend e typecheck API; adattati i test per verificare assenza del campo e creazione senza nome.

**Lasciato aperto:** elenco/reinvio/cancellazione inviti e prova browser/SMTP reale.


### 2026-10-09 — Creazione inviti dalla UI Admin

- Aggiunta pagina `/settings/invites` con form nome/email/ruolo, Guest di default, validazione e normalizzazione; successo con indirizzo/ruolo e azione per un altro invito. Hook tipizzato `useInviteUser` sul POST già esistente.
- Link “Invite users” visibile agli Admin nei menu avatar della Topbar e utente della Sidebar. Guardia rotta per non Admin e controllo nel componente; autorizzazione API invariata.
- Errori inline con campi conservati e possibilità di riprovare. Nel caso `INVITE_DELIVERY_FAILED`, esplicitato che l’invito è salvato e bloccata una seconda creazione per lo stesso form.
- Verifiche: build/lint frontend e 124 test superati. Test jsdom per accesso/menu, validazione, normalizzazione, scelta ruolo, conferma, conflitti, fallimento parziale e richieste duplicate.

**Lasciato aperto:** elenco/reinvio/cancellazione inviti e altre schermate Settings (task 34 resta parziale). Prova browser/SMTP reale da eseguire. Il prossimo incremento della roadmap resta Recently visited nella Dashboard.


### 2026-10-09 — Recupero password, reset e accettazione inviti

- Completato task 28: rotte pubbliche `/forgot-password`, `/reset-password?token=…`, `/accept-invite?token=…`, link Forgot password nel Login e form shadcn condiviso con conferma/visibilità password. Validazione, token mancanti/scaduti, errori inline, controlli bloccati durante le richieste e conferme con ritorno al login.
- Accettazione invito: email e ruolo derivano solo dall’invito; caricamento profilo con il nuovo token, pulizia cache dell’eventuale account precedente, sessione e navigazione Dashboard. Se il caricamento profilo fallisce, si riprova senza consumare nuovamente l’invito.
- Backend: validazione prima di consumare token reset/invito, normalizzazione email e risposta neutra del recupero anche con coda indisponibile. Corretto job reset con template e URL completo; implementato accodamento email invito. Account e accettazione invito sono in transazione con controllo contro doppia accettazione.
- Verifiche: 116 test frontend e 263 API, build/lint frontend e typecheck API superati. Test jsdom per form, errori, retry, sessione; test API per validazione/token/ruoli/job e doppia accettazione; rendering reale dei template reset/invito con mailer mockato.

**Lasciato aperto:** browser e invio SMTP reali non verificati. Reinvio/cancellazione inviti resta parte di Settings: se l’accodamento fallisce dopo la creazione, l’API espone `INVITE_DELIVERY_FAILED` e l’invito resta salvato. Prossimo incremento: Recently visited nella Dashboard (task 29). Warning bundle invariato.



### 2026-10-09 — Commenti riusabili e integrazione reader

- Completati task 33 e integrazione task 31: thread paginati, risposte espandibili su un livello, avatar/data, testo con grassetto/corsivo/codice senza HTML eseguibile. Guest autenticati possono scrivere; modifica solo propria, cancellazione propria o Admin con conferma e avviso sulla rimozione delle risposte.
- Hook tipizzati per pagine/progetti/sezioni; cache ottimistica per creazione/modifica/eliminazione, rollback sugli errori, bozze conservate e controlli bloccati durante le mutazioni. Aggiornamento dettaglio risorsa e attività; nuove radici sulla pagina finale, ritorno alla precedente dopo eliminazione dell’ultima radice.
- Backend: inclusi avatar nelle risposte; respinti corpi vuoti/spazi e risposte a risposte, coerentemente con il limite di un livello della specifica.
- Verifiche: 105 test frontend e 247 API superati, lint/build frontend e typecheck API. Nuovi test per permessi, conferma, formattazione sicura, errori/rollback, bozze, risposte e paginazione.

**Lasciato aperto:** prova nel browser reale; le schermate Project/Section possono riusare il componente ma non lo montano ancora. Prossimo incremento: auth restante (task 28). Resta il warning sulla dimensione bundle.


### 2026-10-09 — Tag e preferiti nelle pagine

- Reader: tag, aggiunta Editor/Admin con suggerimenti, normalizzazione, blocco duplicati e limite di 10; rimozione per autore del tag o Admin. Errori inline e controlli disabilitati durante le richieste.
- Preferiti: toggle disponibile anche ai Guest, stato personale e conteggio dal dettaglio pagina; aggiornamento cache pagina e invalidazione liste/contatori dashboard. GET pagina filtra i preferiti per il richiedente e restituisce solo `favorited`, senza esporre i record.
- Hook tipizzati per ricerca/creazione/rimozione tag e toggle preferito. Le modifiche ai metadati non passano dal salvataggio contenuto e non creano revisioni.
- Verifiche: 95 test frontend e 244 API superati; build/lint frontend e typecheck API superati. Aggiunti test jsdom su ruoli, limiti, duplicati, errori e cache, più test API sullo stato personale del preferito.

**Lasciato aperto:** integrazione commenti (task 33) e verifica nel browser. Resta il warning sulla dimensione bundle.

### 2026-10-08 — Riepilogo del lavoro completato

- Allineati stato attuale e tabella task con le funzionalità editor completate: upload e resize immagini, link, codice con syntax highlighting, compatibilità JSON, autosave, revisioni, menzioni e menu contestuale.
- Task 32 completato; task 31 ancora parziale per tag/preferiti e commenti. Totale: 29 task completati, 8 parziali e 3 non iniziati.
- Ultima verifica: 95 test frontend e 243 backend superati, build/lint frontend e typecheck API riusciti. Autosave verificato anche dall’utente; le prove dell’agente sulle interazioni sono in jsdom.
- Prossimo intervento: tag e preferiti nelle pagine, poi commenti. Restano le verifiche nel browser di menzioni, menu contestuale e revisioni.


### 2026-10-08 — Menzioni e menu contestuale

- Digitando `@` nell’editor si cercano utenti per nome: selezione con mouse o frecce/Invio, chiusura Escape, stati vuoto/errore. Menzione persistita con ID e nome, supportata dallo schema condiviso per reader e revisioni.
- Endpoint autenticato `GET /api/v2/users/mentions`: massimo 8 risultati, solo ID e nome; l’elenco amministrativo utenti resta riservato agli Admin.
- Menu contestuale sulle selezioni di testo con grassetto, corsivo e aggiunta/modifica link; esclusi blocchi codice e selezioni immagine.
- Verifiche: 95 test frontend e 243 backend, lint, build frontend e typecheck API. Interazioni verificate in jsdom; prova browser reale ancora da eseguire.
- Autosave confermato funzionante dall’utente. Prossimo incremento: tag/preferiti per le pagine.


### 2026-10-08 — Autosave editor

- Pagine esistenti salvate dopo 30 secondi di inattività, mantenendo bozza/pubblicazione e visibilità; l’editor resta aperto. La prima creazione è manuale.
- Indicatore salvataggio/orario; modifiche non salvate ed errore conservati in caso di fallimento. Upload, contenuto invalido e titolo vuoto sospendono l’autosave.
- Cambio titolo: aggiornamento dello slug nell’editor e uso del nuovo indirizzo per le richieste successive. Salvataggio manuale annulla il timer; protezione uscita durante modifiche e richieste pendenti.
- Verifiche: 88 test frontend, build e lint. Test autosave con timer controllati in jsdom; verifica browser reale da eseguire.
- Prossimi interventi del task 31: mentions e menu contestuale.


### 2026-10-08 — Drawer revisioni

- Pulsante `View history` nel reader: versione corrente, cronologia paginata e anteprima con lo stesso renderer della pagina.
- Editor/Admin possono ripristinare una revisione dopo conferma; errori visibili e retry, aggiornamento delle cache e navigazione al nuovo slug quando cambia il titolo.
- Backend: snapshot e aggiornamento atomici, slug univoci e controllo della revisione corrente per impedire un ripristino su una pagina modificata nel frattempo.
- Verifiche: 83 test frontend, 240 backend, lint/build frontend e typecheck API. Interazioni coperte in jsdom; prova nel browser reale ancora da eseguire.
- Prossimo incremento: autosave nell'editor. Diff delle revisioni opzionale, non implementato.


### 2026-10-08 — Ridimensionamento immagini nell'editor

- Ripristinata su richiesta la visibilità originale delle maniglie (hover/selezione): la segnalazione riguardava il reader, che correttamente non le mostra.

- Attivato il resize nativo Tiptap Image: quattro maniglie agli angoli, proporzioni conservate e dimensioni minime. Width/height persistono nel contenuto HTML/JSON e sono rispettate nel reader, che non mostra maniglie.
- Stili condivisi per tema light/dark; larghezza massima limitata al contenitore e altezza automatica per schermi piccoli. Maniglie visibili su hover/selezione e sui dispositivi senza hover.
- Verifiche: 76 test frontend, lint e build. Test di trascinamento da 400×200 a 600×300 e riapertura nel reader. Nessuna modifica backend o migrazione necessaria; verifica visiva in browser reale ancora da eseguire.


### 2026-10-08 — Reader/editor: immagini, link, codice e contenuti legacy

- Schema condiviso reader/editor con supporto a documenti Tiptap JSON, HTML e testo semplice. JSON non documentale resta testo; nodi/mark non supportati vengono segnalati, bloccando il salvataggio invece di perdere il contenuto originale.
- Upload immagini via pulsante, incolla e drop (JPEG/PNG/WebP/GIF, massimo 10 MB), errori e stato di attesa. Salvataggio sospeso durante upload, inserimento dell'URL persistente e protezione navigazione. Aggiunta rotta pubblica `/uploads/*` che legge da storage solo percorsi registrati in DB, coerente con bucket public-read; header CORP adatto a frontend/API su origini diverse.
- Dialog link: aggiunta/modifica/rimozione, selezione preservata, URL web/email/locali e rifiuto protocolli eseguibili. Lowlight condiviso per codice, selettore linguaggio e colori adattati al tema.
- Invalidata anche la query del dettaglio pagina dopo salvataggio, per mostrare subito il contenuto aggiornato nel reader.
- Verifiche: 75 test frontend (inclusi test interazione Testing Library/jsdom), 237 API, lint/build frontend e typecheck API. Prova MinIO reale: upload 201, lettura 200 di WebP valido e pulizia 200. Nessuna pagina esistente modificata dalla prova. Browser reale ancora da verificare; warning dimensione bundle resta aperto.
- Prossimo incremento: drawer revisioni con anteprima/ripristino, poi autosave.


### 2026-10-08 — Eliminazione pagine dal reader

- Aggiunto pulsante Delete page solo ADMIN, conferma con titolo pagina, blocco durante la richiesta ed errore inline con possibilità di riprovare. Annullare non invia DELETE.
- Successo: ritorno a `/projects/:slug?section=:sectionSlug`, invalidazione liste/contatori e rimozione cache della pagina. Il backend continua a usare soft delete e a rifiutare utenti non Admin.
- Corretti i conteggi pagine di sezioni e progetti per escludere `deletedAt` valorizzato.
- Verifiche: 46 test frontend, 234 API, lint/build frontend e typecheck API superati. Nuovi test su permessi reader, contratto DELETE/errori e navigazione/cache dopo successo. Prova delle interazioni nel browser ancora da eseguire: annullamento, conferma, errore e intero ciclo CRUD.


### 2026-10-08 — Login: conflitto porta PostgreSQL

- Riprodotto 500 al login; log Prisma P1000 anche su refresh/settings. La porta 5433 era occupata da `postgres_db`, mentre `gigawiki-v2-postgres-1` era fermo.
- Porta Compose parametrizzata con `POSTGRES_PORT` (default 5433). Configurazione locale impostata a 5434 e DATABASE_URL allineata; riavviato solo PostgreSQL GigaWiki conservando `gigawiki-v2_postgres_data`. Verifica lettura riuscita: 3 utenti, 2 pagine.
- Corretto il percorso del cookie refresh a `/api/v2/auth` per includere logout; rimozione del vecchio cookie su login/refresh/logout. 234 test API e typecheck superati. Trigger riavvio nodemon per caricare il nuovo ambiente.


### 2026-10-08 — Tema light e selettore

- Aggiunti token light, bottone sole/luna nella Topbar e nelle schermate auth, preferenza locale persistente e applicazione prima del caricamento React. Anche i toast seguono il tema.
- Adattati login, corpi delle card Subject/Project, tag, skeleton e ombre ai token. I banner colorati restano invariati. Corretti i colori del contenuto wiki che usavano direttamente i canali OKLCH invece di `oklch(var(...))`.
- Verifiche: 41 test frontend (inclusi 6 nuovi sul tema), lint e build. Restano verifica visiva nel browser e warning bundle già presente. La preferenza non viene sincronizzata con il profilo utente.
- Prossimo incremento: eliminazione pagine nell'interfaccia (solo Admin) e verifica browser del ciclo CRUD, poi compatibilità contenuti, funzioni editor, revisioni e autosave.


### 2026-10-07 — Riepilogo completo della sessione frontend

- **Specifiche e template:** esaminati documenti, prompt, schermate e contratti backend. I template esistenti non coprono da soli l’intera app, ma le schermate mancanti possono essere costruite con shadcn e il tema comune. Non sono stati creati nuovi template Claude Design; l’audit resta una fotografia storica, con nota sullo stato attuale.
- **Fondazione UI e Project:** unificati token dark, font e palette cover; introdotti form e stati condivisi, dettaglio progetto, sezioni inline con CRUD secondo i permessi, riordino drag/pulsanti e lista pagine paginata. Corretti contratti auth/settings, errori API e proxy Vite.
- **Ambiente locale:** diagnosticato `EADDRINUSE` sulla porta 3001 in presenza di API Docker e processo locale. Documentato che `docker compose up` carica anche l’override API, mentre `docker compose -f docker-compose.yml up -d` avvia l’infrastruttura. Chiarito l’uso di Prisma Studio per consultare il database; nessun reset o migrazione distruttiva effettuati.
- **Registrazione Mailtrap:** aggiunti Register, Verify email e reinvio, validazione e gestione errori; corretti template/job/URL di verifica e configurazione SMTP. Creato comando mirato `registration:enable` con invalidazione cache. La registrazione è stata confermata dall’utente; il ruolo EDITOR/ADMIN è stato assegnato manualmente da Prisma Studio.
- **Pagine wiki:** implementati scelta subject/progetto/sezione, creazione, reader e modifica Tiptap, formattazione, tabelle, bozza/pubblicazione, visibilità e protezione delle modifiche non salvate. Collegati lista e ricerca; validate POST/PATCH; corretti slug invariato e collisioni alla rinomina. Nessuna nuova migrazione Prisma necessaria.
- **Navigazione:** breadcrumb condivisi e accessibili; sezione selezionata conservata nell’URL. Le API includono i dati degli antenati per evitare richieste aggiuntive.
- **Git:** ampliato `.gitignore` per env/log/cache/file locali, mantenendo esempi e documentazione; verificati 20 percorsi. Nessun `.env` con credenziali tracciato. `.claude/settings.local.json` resta nell’indice. Codice incluso nel commit utente `c12f73a`; questo aggiornamento riguarda solo documentazione.
- **Verifiche finali:** 234 test API (17 file), 35 test frontend (7 file), typecheck API, lint e build frontend superati. Tiptap 3.31.4 installato dall’utente dopo il blocco npm dell’ambiente agente. Prova browser del ciclo pagine non eseguita dall’agente; warning bundle Vite non bloccante.

**Restano aperti:** dettagli avanzati del task 31 e test browser; recupero password/inviti; CRUD Subject e cover; revisioni/commenti/favorites/settings; CI. Nessun task parziale è dichiarato completo solo per la presenza del flusso base.

### 2026-10-07 — Creazione, modifica e lettura delle pagine

- Aggiunte rotte di creazione nella sezione, lettura e modifica; collegati lista del progetto, ricerca e azioni globali “New page”. Le azioni globali permettono di scegliere subject, progetto e sezione con paginazione.
- Preparato editor Tiptap con formattazione, titoli, liste, citazioni, codice e tabelle; form shadcn per titolo e visibilità, bozza/pubblicazione e avviso per modifiche non salvate. Il contenuto viene salvato come HTML e letto tramite lo schema Tiptap; i contenuti legacy di testo restano nodi di testo.
- GET pagina include progetto e sezione per la navigazione. POST/PATCH validano i campi. PATCH conserva lo slug quando il titolo è invariato e risolve collisioni quando viene rinominato.
- Verificati backend (234 test e typecheck) e test frontend; lint frontend superato. Non eseguita prova nel browser.

**Aggiornamento:** pacchetti Tiptap installati dall’utente; build frontend verificata con successo durante il successivo incremento sui breadcrumb. Upload immagini, autosalvataggio, commenti e cronologia UI non fanno parte di questo incremento.

---

### 2026-10-07 — Breadcrumb navigabili

- Breadcrumb condivisi per progetto, lettura pagina e editor: Home → Subjects → subject → progetto → sezione → pagina. La posizione corrente è testo con `aria-current="page"`; gli antenati sono link con focus visibile.
- Il link alla sezione usa `/projects/:slug?section=:sectionSlug`. La selezione delle sezioni aggiorna l’URL e si ripristina aprendo un link o tornando indietro.
- Le API di dettaglio progetto/pagina includono nome e slug del subject per costruire la gerarchia senza richieste aggiuntive.
- Verificata build frontend dopo l’installazione Tiptap; aggiunti controlli sui link ai livelli superiori e sul ritorno alla sezione.

---


### 2026-10-07 — Revisione .gitignore

- Aggiunte esclusioni globali per varianti `.env`, log, cache pnpm/Vite, artefatti locali ed editor; mantenuti versionabili gli esempi `.env`.
- Rimossa la regola inefficace `./docs`: la documentazione resta versionabile. Conservate le esclusioni preesistenti dei due file di riferimento.
- Verificate le regole con `git check-ignore --no-index` su 20 percorsi, compresi migrazioni Prisma, asset, lockfile e documentazione. Nessun `.env` con credenziali risulta tracciato.
- `.claude/settings.local.json` è già tracciato: la nuova regola non lo rimuove dall’indice; nessun file è stato rimosso o modificato nello staging.

### 2026-10-07 — Registrazione e verifica email con Mailtrap

- Aggiunte pagine `/register` e `/verify-email`, AuthLayout shadcn, form validati, conferma registrazione e reinvio verifica. Il link Create account del Login è attivo e gli errori API sono leggibili.
- Corretto il contratto email: template `verify` e URL completo con token nel job BullMQ. SMTP usa le credenziali del `.env`, TLS implicito su porta 465 e timeout di connessione. Il worker è verificato con rendering reale del messaggio e mailer mockato.
- Registrazione valida i dati, normalizza l’email e gestisce duplicati; account GUEST con email non confermata. Login bloccato finché la verifica non è completata. Token monouso con scadenza 24 ore; nuova rotta per reinvio con conferma neutra.
- Gestito il caso parziale in cui l’account viene creato ma il job non può essere accodato: il frontend propone reinvio senza una seconda registrazione.
- Creato `registration:enable`: upsert mirato `ALLOW_SELF_REGISTRATION=true` e invalidazione cache Redis. Tentativo di esecuzione bloccato dall’ambiente con EPERM sulla connessione locale a PostgreSQL, pur attivo; **valore live non verificato né aggiornato da questa sessione**.
- Test: 228 backend e 29 frontend verdi; typecheck API e lint frontend verdi. Verifica reale SMTP e browser non eseguita da questo ambiente.

**Aggiornamento finale:** l’utente ha confermato che la registrazione funziona dopo la configurazione Mailtrap e ha cambiato il ruolo tramite Prisma Studio per provare le pagine. L’ambiente dell’agente non ha verificato direttamente il valore live di `ALLOW_SELF_REGISTRATION` né l’invio SMTP; il precedente EPERM non è un blocco attuale per il test locale confermato. Restano le altre pagine auth.

### 2026-10-07 — Base shadcn e dettaglio Project

- Tema dark unificato in `styles/tokens.css`, alias `--db-*`/`--gw-*`, font condivisi e palette cover estratta. Componenti shadcn ora usati dalla UI.
- Aggiunte primitive condivise per form risorse, stati vuoti/errore/caricamento, paginazione e conferme di eliminazione. Il dialog di creazione Project riusa quello di modifica.
- Nuova rotta `/projects/$slug`, sezioni inline, creazione/modifica/eliminazione secondo i permessi API, riordino e lista pagine paginata. Sidebar con caricamento progetti su espansione.
- Impossibile scaricare `@dnd-kit` e Testing Library (registro npm non raggiungibile). Riordino implementato con drag nativo e pulsanti per tastiera/touch; Vitest già presente nel workspace riutilizzato come dipendenza frontend, senza download.
- Corretti contratti sessione/settings (refresh `{ accessToken }`, me `{ user }`, settings dizionario diretto), errore API strutturato, retry 401 del login e due errori TypeScript preesistenti. Proxy Vite `/api` per sviluppo senza URL configurato.
- Build frontend e lint verdi; 17 test passati su contratti, sessione/settings, ordine e visibilità azioni per Guest/Editor/Owner/Admin. Nessuna modifica agli handler backend. Dettagli e limiti in `apps/web/README.md`.

**Lasciato aperto:** reader/editor (le righe pagina mostrano solo metadati), upload cover, CRUD completo Subject, auth restante, revisioni/commenti e settings. Verifica browser delle interazioni ancora da eseguire.

### 2026-09-14 — Audit del materiale grafico prima di riprendere il frontend

Nessuna modifica al codice. Sessione di sola analisi, su richiesta: capire se il materiale di design basta a completare la Fase 4. Esito completo in [`FRONTEND_DESIGN_AUDIT.md`](./FRONTEND_DESIGN_AUDIT.md).

- **Cosa è stato analizzato:** `DESIGN_PROMPTS.md` (20 prompt + header di design system) contro il codice reale di `apps/web` (5.362 righe di pagine e layout), `index.css`, `tailwind.config.ts`, `index.html`, le dipendenze di `apps/web/package.json`, gli asset in `public/` e `src/assets/`, lo schema Prisma per i campi che le schermate richiedono (cover, `color`/`icon`, `Activity.ip`) e le specifiche dei task 24–35.
- **Copertura:** 2 schermate su 20 hanno un design generato (Dashboard ×2, Login); 5 su 20 sono implementate. Subjects e Subject detail sono state improvvisate senza design file — regge finché sono griglie di card, non reggerà su editor, diff e tabelle.
- **Il problema non sono le schermate mancanti, è che il design system non è codice.** Quattro palette (`--gw-*` solo per Login, `--db-*` per tutto il resto, `COVER_COLORS` hardcoded nel modal, i token shadcn slate ancora ai default light-mode) e tre combinazioni tipografiche, nessuna uguale a quella scritta nell'header dei prompt. `--gw-*` e `--db-*` sono però quasi identici come valori: consolidarli è a rischio quasi zero.
- **shadcn è installato e inutilizzato:** 15 componenti, zero import dalle pagine; anche `App.tsx` è codice morto. Il codice applicativo ha 310 `style={{…}}` inline e ripete `initials()` in 4 file, `timeAgo()` in 2, `toneForColor()` in 2.
- **Otto decisioni da prendere prima di generare altro design** (audit §3b): tipografia long-form, colori del diff, tema chiaro sì/no, cover o tinta per i progetti, logo/brand (oggi il favicon è ancora quello viola del template di partenza), illustrazioni per gli empty state, set di icone (lucide è già in dipendenza ma inutilizzato), densità delle tabelle dati.
- **Librerie mancanti** per i task 30–34: tiptap e estensioni, lowlight, `@dnd-kit/*`, `@tanstack/react-table`, `dayjs`.
- **Conflitti fra `DESIGN_PROMPTS.md` e `GIGAWIKI_V2_TASKS.md`** su Project detail, Section detail e Settings (audit §4): vanno sciolti prima di generare quelle schermate, altrimenti si progetta due volte.
- Verificato di passaggio che il lavoro sul task 30 dato per «in staging» nella voce precedente è in realtà committato (`2b2373d`). `.claude/settings.local.json` è finito nel commit.

**Lasciato aperto:** le 8 decisioni di §3b, in particolare tipografia long-form e tema chiaro, che bloccano i task 31–33. Il percorso a basso attrito, se si vuole avanzare subito senza nuovo materiale grafico, è il task 28 (pagine auth, ricalcabili dal Login) e la schermata Favorites.

### 2026-09-09 — Ambiente di sviluppo: pnpm locale + fnm

Nessuna modifica al codice applicativo. Sessione dedicata a rendere il progetto indipendente da cosa è installato sulla macchina.

- La macchina non aveva `pnpm` e girava su Node 26.7.0 (Homebrew), mentre `.nvmrc` chiede la 22. Node 26 non include più `corepack`, quindi il percorso di bootstrap documentato non funzionava.
- Aggiunto **pnpm locale al progetto**: `.tools/` (in `.gitignore`) con pnpm 10.33.0, la versione fissata in `packageManager`, installato con `npm install --prefix .tools`. Non tocca `package.json` né `pnpm-lock.yaml`.
- Aggiunto **`bin/pnpm`**: wrapper che legge la versione da `packageManager`, la installa in `.tools/` se manca, mette `.tools/node_modules/.bin` nel `PATH` (necessario a Turborepo, che invoca `pnpm run` nei sotto-pacchetti) e delega. Su una macchina nuova basta `./bin/pnpm install`.
- **Reinstallate tutte le dipendenze.** Il `node_modules` presente veniva da un'altra macchina (`storeDir: /Users/giga/…`, inesistente qui), quindi pnpm l'ha ricreato da zero: 904 pacchetti. Dopo il reinstall è servito `prisma generate`.
- **Configurato fnm** (`brew install fnm`, Node 22.23.2 come default) con `eval "$(fnm env --use-on-cd --version-file-strategy recursive --shell zsh)"` in `~/.zshrc`. `recursive` serve perché `.nvmrc` sta in root e si lavora spesso da `apps/api`. Backup in `~/.zshrc.bak-*`.
- `argon2`, `bcrypt` e `sharp` non hanno richiesto rebuild passando da Node 26 a 22: sono N-API, quindi ABI-stabili tra major.
- Valutata e **scartata** l'idea di spostare l'ambiente Node di sviluppo in Docker. Motivi: i moduli nativi obbligherebbero a tenere `node_modules` in un volume interno al container, lasciando l'IDE senza type resolution (due installazioni invece di zero); il watch di Vite/nodemon su bind mount macOS richiede polling; e gli hook husky girerebbero comunque sull'host. Il Dockerfile esistente copre già build di produzione e CI, che è il caso in cui Docker serve davvero.
- Verifiche finali: `typecheck` verde, 212 test passati, `prisma generate` senza più l'avviso di versione Node.

- Rimosso il Node di Homebrew, che dopo fnm sembrava ridondante. Questo però ha rotto i git hook: il ragionamento teneva conto solo delle shell interattive, non di quelle non interattive in cui girano gli hook. Sistemato con `~/.config/husky/init.sh` e facendo puntare gli hook a `./bin/pnpm` — vedi «Toolchain» sopra. Verificato end-to-end: `commit-msg` rifiuta `bad message` e accetta un messaggio convenzionale, `lint-staged` si risolve.
- Reinstallato poi il Node di Homebrew (26.8.1) come fallback di sistema, verificando che fnm mantenga la precedenza sia in shell interattiva sia negli hook.

**Lasciato aperto:** il lavoro sul task 30 resta in staging, non committato.

### Sessioni precedenti

> Ricostruite dalla cronologia git: prima di questo documento non esisteva un registro per sessione, quindi il raggruppamento è per data di commit, non per sessione reale.

| Data | Commit | Contenuto | Task |
|---|---|---|---|
| 2026-08-30 | `fb1c8ea` → `0239d2d` | `color`/`icon` su Subject, fix `searchVector` sul model Page, estrazione di `lib/slugify`, modulo Settings, Dockerfile API + override compose di produzione | 20, 38 |
| 2026-05-31 | `d348893` | Login e layout della dashboard | 27, 28, 29 |
| 2026-05-28 | `7863ef0` → `cb26186` | `DESIGN_PROMPTS.md`, migrazione search vector, init frontend, React Query + Zustand | 8, 24, 25, 26 |
| 2026-05-27 | `5e4eddd`, `36474b2` | Autenticazione migliorata, seed e inviti via email | 10, 22, 23 |
| 2026-05-21 | `f5d7230`, `476b46c` | Tutte le rotte, tutti i plugin | 6, 12–20 |
| 2026-05-15 | `9b89a66` | Types e schemi condivisi | 4 |
| 2026-05-12 | `ebb4893` | Rotte protette | 6 |
| 2026-05-07 | `0071a3d` | CRUD users | 11 |
| 2026-05-03 | `f8c225b` | Fix TypeScript nelle rotte projects | — |
| 2026-04-18 | `0d8a6c9` → `8a32505` | Scaffold del monorepo, porta MinIO, pulizia del tracking | 1, 2, 3 |

Materiale di riferimento non ancora incorporato qui: [`API_TEST_RESULTS.md`](./API_TEST_RESULTS.md) (esiti dei test API, 2026-05-27). I prompt di design stanno in [`DESIGN_PROMPTS.md`](./DESIGN_PROMPTS.md), il loro stato di copertura in [`FRONTEND_DESIGN_AUDIT.md`](./FRONTEND_DESIGN_AUDIT.md).

---

## Template per una nuova voce

```markdown
### AAAA-MM-GG — Titolo breve

- Cosa è cambiato, in punti. Un punto per decisione o per modifica sostanziale.
- Le scelte non ovvie vanno motivate: fra sei mesi il «perché» è l'unica parte non ricostruibile dal diff.

**Lasciato aperto:** cosa resta da fare e dove ci si è fermati.
```
