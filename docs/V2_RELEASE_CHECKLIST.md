# Chiusura operativa V2

Aggiornamento: 3 novembre 2026. F01–F14 e incrementi V1 approvati implementati, PDF incluso. Import dati/password V1 e revisione grafica generale esclusi.

**Confronto V1 del 16 ottobre:** il codice originale è ora disponibile e il confronto statico è completato in [V1_V2_FEATURE_COMPARISON.md](V1_V2_FEATURE_COMPARISON.md), inclusi PDF e backlog delle differenze. Il confronto fotografa lo stato prima dell’implementazione; gli incrementi ora applicati sono descritti nella guida funzionale e non sostituiscono i collaudi browser/email sotto.

**Stato: chiusura ancora aperta.** Ambiente locale attivato e collaudi Chromium/SMTP locale eseguiti il 3 novembre; dettagli e sottocasi manuali residui nel [rapporto operativo](V2_VALIDATION_2026-11-03.md). La consegna alla casella reale e la CI del candidato finale restano aperte. Traguardo concordato: versione verificata su `dev`, senza merge in `main` o deployment. Git esclusivamente dell’utente.

## Verifiche del 3 novembre 2026

- [x] Otto migrazioni già presenti nell’app, checksum e stato Prisma corretti. Client rigenerato; nessuna nuova migrazione applicata.
- [x] Backup privato in `.tools/backups/20261103-121953/`, ripristinato e confrontato su tutte le 16 tabelle.
- [x] Segreto PDF locale configurato; renderer isolato e gateway loopback attivi, PDF reale generato dall’API e da Chromium Guest.
- [x] 357 test API, 233 frontend, 3 renderer e 31 PostgreSQL superati; typecheck/lint/build verificati. Workflow validato con actionlint.
- [x] Corretti gateway PDF, riapertura tabelle Tiptap, layout mobile e benvenuto email, con regressioni pertinenti.
- [x] Collaudi Chromium su quattro ruoli e viewport 1440/390 px, inclusi autosave reale, conflitto, immagini, logo, cestino, account temporanei e gestione utenti. Vedere il rapporto per l’estensione effettiva dei casi B01–B26.
- [x] E01–E05 provati verso Mailpit locale: SMTP/worker/template/link e flussi browser/API reali, senza destinatari esterni. Token reset/verifica scaduti soltanto in Redis temporaneo.
- [x] SMTP configurato dell’app: connessione/autenticazione riuscite senza invii. MinIO: scrittura/lettura di un nuovo oggetto sintetico, poi rimosso.
- [x] Build API Docker e smoke runtime con shared/Prisma, login Guest, immagine persistente e PDF superati su dipendenze temporanee. Backup e `.tools/` assenti dall’immagine.
- [ ] Conferma visiva dell’utente e sottocasi browser rimasti nel rapporto.
- [ ] Consegna e resa dei messaggi nella casella reale del proprietario.
- [ ] Operazioni Git dell’utente e cinque job CI verdi sul candidato finale.

I risultati del 16 e 14 ottobre sotto sono storici. Le caselle manuali aperte non vengono chiuse sulla base dei soli test automatici o di prove parziali.

## Incrementi V1/V2 — attivazione e collaudo

Implementazione e contratti in [V1_FEATURE_IMPLEMENTATION.md](V1_FEATURE_IMPLEMENTATION.md). Il confronto statico resta storico rispetto alla base `47cee08`. Migrazione dati V1, cancellazioni definitive e pulizia asset escluse; R09 conserva le revisioni.

- [x] Typecheck, lint e build locali superati; 350 test API, 225 frontend, 3 renderer e 30 PostgreSQL superati.
- [x] Nuova migrazione additiva predisposta e verificata da zero su PostgreSQL temporaneo dedicato.
- [x] Renderer PDF in container sandboxato verificato con PDF di prova; nessun contenuto dell'app utilizzato.
- [x] Otto migrazioni già presenti nell’app, verificate il 3 novembre dopo backup; Prisma rigenerato e API avviata. Nessuna nuova migrazione applicata in questo controllo.
- [x] `PDF_RENDERER_SECRET` configurato localmente; profilo `pdf` con renderer e gateway avviato e verificato il 3 novembre.
- [ ] Registrare B19–B26 oltre ai precedenti casi browser/email; correggere e ricollaudare eventuali difetti.
- [x] Incremento pubblicato su `dev` in `30c09c5143bf0413edbe227e9727823257f033f5`: [CI 38882985629](https://github.com/gigapin/gigawiki-v2/actions/runs/38882985629) verde in quality, test-api, test-web, test-pdf e build. Container temporanei rimossi. Il successivo aggiornamento documentale richiede il proprio controllo CI.

## Verifiche del 16 ottobre 2026

- [x] Base applicativa `f6be5cac413355159bc02750438b63e265890416` su `dev`, identica al branch remoto verificato in lettura. Include le modifiche del 14 ottobre precedentemente descritte come locali.
- [x] CI della base: [run 38570737573](https://github.com/gigapin/gigawiki-v2/actions/runs/38570737573), `quality`, `test-api`, `test-web`, `build` tutti verdi sul medesimo SHA.
- [x] `./bin/pnpm turbo typecheck lint test build`: 11 task riusciti (6 da cache), 343 test API ordinari e 218 frontend superati; 20 test DB esclusi dal comando standard, eseguiti separatamente sotto.
- [x] Tutte le sette migrazioni applicate da zero su PostgreSQL 16 temporaneo `gigawiki_test`; suite API 8/8, Settings 3/3 e parità/concorrenza 9/9 superate. Nessuna scrittura sul database dell'app. Container temporaneo rimosso al termine, senza volumi persistenti.
- [x] Guide Settings e Contributing allineate a database temporaneo, logo e servizi attuali; procedura manuale con casi B01–B18 ed E01–E05 pronta.
- [ ] Eseguire e registrare tutti i casi browser/email sul candidato finale; correggere e ricollaudare gli eventuali difetti.
- [x] Guida e aggiornamenti pubblicati su `dev` nel commit `b6721e9f249432fd0fb00fe8003c04e387b5b3d6`; [run 38873305042](https://github.com/gigapin/gigawiki-v2/actions/runs/38873305042) completata con `quality`, `test-api`, `test-web`, `build` tutti verdi sullo stesso SHA. Questo risultato non chiude i collaudi manuali e non certifica commit successivi.

Log locali temporanei: `/tmp/gigawiki-v2-validation-20261016.log` e `/tmp/gigawiki-v2-db-validation-20261016.log`; i risultati sintetici sono conservati qui. Warning non bloccanti: console API, React Compiler/TanStack Table, Browserslist, chunk oltre 500 kB, query concorrenti `pg` e output coverage assente per i task Turbo test.

## Verifiche precedenti — 14 ottobre 2026

- [x] Base: `dev`, commit `af7e030`; interventi post-audit già committati dall'utente.
- [x] Database app: sette migrazioni già applicate, compresa `20261013000000_activity_subject_storage_driver`; nessuna nuova migrazione necessaria.
- [x] Audit accessi in sola lettura: 2 Subject, 2 Project, 3 Section, 4 Page; due bozze attive e una pagina eliminata segnalate. Proprietà e contenuti invariati.
- [x] 343 test API ordinari, 20 PostgreSQL su database temporaneo, 218 frontend; lint, typecheck e build superati.
- [x] Quattro nuovi test di apertura diretta delle rotte reader/editor e navigazione reader → editor.
- [x] Build Docker e smoke runtime health/shared/Prisma su database temporaneo.
- [x] Storage locale: lettura dopo nuovo processo e persistenza dopo riavvio del container con volume.
- [x] MinIO/S3 configurato: upload, lettura e cancellazione di un solo asset temporaneo.
- [x] SMTP: connessione e autenticazione riuscite; nessun messaggio inviato.
- [x] CI di `af7e030` verde: [run 38559849609](https://github.com/gigapin/gigawiki-v2/actions/runs/38559849609). La verifica della base più recente è riportata sopra.

## Attivazione permessi — completata il 14 ottobre 2026

`ENFORCE_CONTENT_ACCESS=true` nell’ambiente locale dell’app, dopo conferma esplicita del proprietario. Il default per nuove installazioni rimane false. Rapporto dettagliato fuori dal
repository: `/tmp/gigawiki-content-access-audit-20261014.txt`. Backup e rapporto sono temporanei: conservarli altrove prima di riavviare la macchina. Se il rapporto non è disponibile,
rieseguire `./bin/pnpm --filter gigawiki-v2-api content-access:audit`.

- [x] Il proprietario ha confermato proprietà/visibilità attuali e bozze nascoste ai Guest.
- [x] Backup aggiornato: `/tmp/gigawiki-v2-policy-activation.bXEL9x/database.dump`; verificati elenco e ripristino integrale in PostgreSQL temporaneo. Confronto prima/dopo passato; temporaneo rimosso.
- [x] API non in esecuzione al cambio; impostato `ENFORCE_CONTENT_ACCESS=true` nel `.env` locale.
- [x] Eseguito `sessions:invalidate`: quattro account aggiornati, zero refresh token residui. API/web avviati con `./bin/pnpm dev`.
- [x] Token valido prima della revoca ora respinto con 401; JWT della versione corrente accettato con 200. Filtri Guest e liste API verificati senza bozze. Verifica HTTP sul server avviato: health/web 200, vecchia sessione e contenuti senza login 401.
- [x] Contenuti, proprietà e visibilità identici al backup. Oltre a refresh token e authVersion cambia soltanto il timestamp automatico di modifica degli account.
- [ ] Completare nuovo login nel browser, confermare cache vuota e collaudare la matrice sotto.

Non cambiare automaticamente proprietà o visibilità. In caso di difetti mantenere
l'app sospesa e correggere; riaprire con policy disattivata richiede una decisione
esplicita sugli accessi. La revoca sessioni resta valida anche dopo rollback della
configurazione. Non occorre annullare la migrazione già applicata.

## Collaudo browser — a cura dell'utente

Usare Admin, Editor proprietario, altro Editor e Guest. Creare contenuti di prova
riconoscibili e rimuovere solo quelli al termine. Registrare data, ruolo, esito e
passi per riprodurre eventuali difetti. Passi dettagliati e registro esiti in [V2_MANUAL_TESTS.md](V2_MANUAL_TESTS.md); non segnare come PASS casi solo documentati o verificati in jsdom.

| Caso | Risultato atteso | Esito |
| --- | --- | --- |
| Login, reload e logout | Sessione ripristinata al reload; logout revoca l'accesso. | Da verificare |
| PUBLIC/PRIVATE e antenati | PUBLIC per autenticati; PRIVATE proprietario/Admin; proprietà del discendente non supera privacy degli antenati. | API verificata; browser aperto |
| Bozze e restricted | Guest senza bozze; restricted proprietario/Admin; scrittura contenuti solo Editor/Admin autorizzati. | API verificata; browser aperto |
| Ricerca, sidebar, preferiti, visite, commenti | Stessi limiti delle letture dirette, senza titoli o risultati non accessibili. | API verificata; browser aperto |
| Antenati eliminati e revisioni | Discendenti nascosti; Guest senza cronologia; revisioni/restore solo Editor/Admin autorizzati. | Da verificare |
| Sidebar e spostamento Project | Espansione fino a Section e ripristino da URL; spostamento aggiorna entrambi i Subject. | Da verificare |
| Tag Project e sezioni | Modal tag multiplo accanto a Edit, sezioni selezionabili e azioni a icone nel riquadro sinistro; pannelli preferiti/commenti dei contenitori rimossi. | Chromium verificato il 3 novembre; conferma utente aperta |
| Editor | Toolbar completa; Save draft mantiene editor e stessa pagina; Publish apre reader; autosave conserva lo stato. | Da verificare |
| Due editor | Secondo salvataggio con revisione superata riceve 409 e conserva testo locale. | Da verificare |
| Logo/avatar/cover/immagini | Upload e lettura corretti, rimozione logo con fallback, asset persistenti dopo riavvio e S3 precedenti leggibili. | Da verificare nella UI |
| Aspetto | Light/dark leggibili nelle schermate toccate. | Da verificare |

## Email e consegna — ancora aperte

- [ ] Con casella di prova del proprietario: invito → consegna → accettazione → sessione; verifica account e reset password completi.
- [ ] Verificare URL, nome/logo, token usati/scaduti, reinvio ed errori di accodamento/invio senza perdita del form.
- [ ] Dopo commit e push: `quality`, `test-api`, `test-web`, `build` verdi sullo SHA pubblicato.
- [ ] Registrare gli esiti nel session log; chiusura V2 dopo completamento dei collaudi residui.

L'autenticazione SMTP non dimostra consegna o correttezza dei link. Lo smoke S3
riguarda MinIO configurato, non AWS esterno. I test rotte usano jsdom e schermate
isolate; non sostituiscono il browser con l'editor completo.

## Manutenzione e limiti

Configurazione centralizzata in `apps/api/src/config/env.ts`; re-export inutilizzato
eliminato. Servizio e dichiarazione volume Meilisearch rimossi dal Compose senza
eliminare i volumi dati esistenti. Impostazioni locali Claude tolte dall'indice Git,
conservate sul disco e già escluse da ignore.

Reader/editor caricati su richiesta: JavaScript iniziale circa 789 kB minificati
complessivi contro 1.465 kB prima (circa 236 contro 443 kB gzip), inclusi i chunk
precaricati dall'HTML. Il chunk wiki da circa 632 kB arriva aprendo una pagina.
Non è una misura di latenza nel browser. Restano warning bundle oltre 500 kB,
console API, React Compiler/TanStack Table, Browserslist e `pg`.
