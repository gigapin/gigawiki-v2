# Collaudo operativo — 3 novembre 2026

Implementazione F01–F14/R01–R15 presente e ambiente locale attivato. Restano i sottocasi manuali elencati sotto, la consegna email esterna e la CI del candidato finale. Nessun comando Git eseguito; nessuno SHA del workspace rilevato. Commit, push, merge e deployment non eseguiti.

## Ambiente dell’app

- Database locale `gigawiki`, PostgreSQL 16 sulla porta 5434: otto migrazioni già applicate, incluse quelle del 16 ottobre. Checksum identici ai file del workspace e `prisma migrate status` aggiornato. Nessuna nuova migrazione applicata, nessun reset o seed.
- Backup privato: `.tools/backups/20261103-121953/database.dump`, con copia del precedente ambiente e risultato della verifica. Ripristino completo su PostgreSQL temporaneo e confronto identico delle 16 tabelle. `.tools/` è esclusa da Git e ora anche dal contesto Docker; conservarla prima di reinstallare gli strumenti locali.
- Prisma rigenerato; `ENFORCE_CONTENT_ACCESS=true` conservato. Nessuna modifica a proprietà, visibilità, ruoli o contenuti reali per il collaudo.
- Segreto PDF casuale configurato soltanto nel `.env` locale, senza pubblicarlo. Renderer su rete interna dedicata; gateway Nginx su `127.0.0.1:3002`. API sul Mac usa il gateway, API Docker usa direttamente `http://pdf:3002`.
- API/web locali avviati su 3001/5173. Health API/web/PDF: 200; elenco Subject senza autenticazione: 401.
- SMTP dell’app: connessione e autenticazione riuscite, nessun messaggio inviato a caselle esterne. MinIO configurato: scrittura, lettura e rimozione di un solo oggetto sintetico; nessun asset preesistente modificato.

## Correzioni verificate

1. **PDF locale:** una porta dichiarata sul solo network Docker interno non era raggiungibile dal Mac. Il nuovo gateway espone solo loopback e conserva l’isolamento del renderer. Lo smoke CI ora passa attraverso il collegamento host e verifica salute, 401 senza segreto, 400 su input invalido e PDF reale.
2. **Tabelle:** Tiptap serializza `colgroup`, `col` e `min-width`; il validatore li rifiutava alla riapertura della pagina salvata. Ora sono supportati e le larghezze ammesse sono conservate nella sanitizzazione PDF. Regressione con vero editor: salvataggio/riapertura, documento invariato e ulteriore modifica; CSS eseguibile ancora eliminato nel PDF.
3. **Mobile e tastiera:** Dashboard a colonna singola su mobile, colonne del feed contenibili e Topbar adattabile. Ricerca, menu navigazione e logout hanno controlli raggiungibili da tastiera. Ricollaudati Dashboard, Project, reader, editor e profilo a 1440 e 390 px, senza overflow orizzontale, in light/dark.
4. **Benvenuto:** il template non era collegato alla verifica email. Ora viene accodato una sola volta dopo conferma condizionale, con nome utente e URL login completo. Una coda indisponibile non annulla la conferma. Test per doppia conferma, cambio email concorrente e coda fallita; consegna effettiva verificata nel contenitore SMTP locale.
5. **Build Docker:** esclusa `.tools/` per tenere fuori backup/configurazioni/fixture; eliminato il riferimento superfluo al frontend Dockerfile esterno che andava in timeout. Conservati gli stadi di compilazione e packaging dell’API.

## Verifiche automatiche

| Verifica | Esito |
| --- | --- |
| API Vitest | 354 superati; le 30 integrazioni sono eseguite separatamente |
| Frontend Vitest | 226 superati, 30 file |
| Renderer Vitest | 3 superati |
| PostgreSQL temporaneo | Otto migrazioni da zero; 8 API + 3 Settings + 9 parità/concorrenza + 10 incrementi superati |
| Typecheck, lint e build | Verificati localmente; soli warning già noti |
| Workflow CI | actionlint superato; nessuna esecuzione remota avviata o verificata |
| Renderer reale | Build Compose e smoke dal Mac superati; PDF valido anche da Guest e con immagine registrata |
| API Docker | Build del Dockerfile aggiornato superata; runtime con shared/Prisma, policy 401, login Guest, immagine persistente e PDF di 16.489 byte verificati su sole dipendenze temporanee; `.tools/` assente dall’immagine |

Un’esecuzione concorrente dell’intera pipeline ha raggiunto il timeout di 5 secondi in un test frontend preesistente sui link. La suite frontend è stata ripetuta e ha superato tutti i 226 casi senza aumentare timeout o cambiare quel test.

Un ricontrollo delle statistiche DB sul database contenente già le fixture browser ha prodotto due differenze nei conteggi assoluti attesi dalla suite. Il controllo finale è stato quindi eseguito su un altro PostgreSQL vuoto, separato anche dal collaudo browser: tutte le 30 integrazioni sono passate senza cambiare le asserzioni.

Log locali: `/tmp/gigawiki-v2-validation-20261103.log`, `/tmp/gigawiki-v2-final-validation-20261103.log`, `/tmp/gigawiki-v2-web-final-tests-20261103.log`, `/tmp/gigawiki-v2-quality-build-20261103.log`, `/tmp/gigawiki-v2-final-db-clean-20261103.log`. Il primo log precede le correzioni; il log finale DB si riferisce al database vuoto. I conteggi finali sono quelli della tabella.

## Chromium e posta locale

Usati quattro account sintetici Admin/Editor proprietario/altro Editor/Guest e contenuti dedicati su PostgreSQL `gigawiki_test`, Redis separato, upload privati e Mailpit. Frontend/API di collaudo su porte 5180/3180, distinti dall’app. Nessun account reale utilizzato. Chromium è quello dell’immagine Puppeteer 25.14.0, con sandbox attiva.

I limiti HTTP dell’app non sono stati modificati. Nel solo Redis temporaneo sono stati rimossi i contatori di rate limiting tra scenari, perché i quattro profili e i reload condividono lo stesso IP. L’origine sintetica `host.docker.internal:5180` è stata trattata come sicura nel solo Chromium di prova, per usare le API browser disponibili normalmente su `localhost`. Script ed evidenze locali sono in `.tools/qa/`, senza segreti nei documenti pubblici.

| Casi | Parti verificate con browser/API reali |
| --- | --- |
| B01 | Login/reload dei quattro ruoli; logout, URL protetto e cambio account nello stesso profilo senza cronologia Guest |
| B02–B04 | Guest su pubblico, bozza, restricted e privato; Subject privato nasconde discendenti in reader, sidebar, ricerca, preferiti, visite e commenti |
| B05 | Project/Section e selezione ripristinata dall’URL e dal reload |
| B06–B07 | Commenti inizialmente chiusi; bozza conservata chiudendo il pannello; invio, errore di rete, testo conservato e retry senza duplicati |
| B08–B10 | Creazione, due Save draft sulla stessa pagina, Publish nel reader; autosave dopo 30 secondi conserva la bozza; protezione navigazione; salvataggi concorrenti con 409 e testo locale conservato |
| B11–B12 | Drawer cronologia e chiusura Escape; Guest senza cronologia; Section eliminata nasconde discendenti senza eliminarli |
| B13–B14 | Upload PNG inline e lettura dopo reload, PDF Guest con immagine; logo salvato, ricaricato e rimosso |
| B15–B17 | Profilo/avatar e password con vecchia password rifiutata; Guest escluso da Users; ricerca utenti, cambio ruolo, annullamento e cancellazione di un account sintetico; nome sito e registrazione disabilitata/riabilitata |
| B18 | Cinque schermate a 1440/390 px, light/dark persistente e assenza di overflow orizzontale |
| B19–B20 | Export Guest PDF reale, contenuto tabellare e immagine registrata; eliminazione con annullamento, cestino e ripristino UI |
| B21–B24 | Tag Subject e catalogo/destinazione; preferiti completi/rimozione; progetti Miei/Accessibili; fullscreen/Escape; disabilitazione commenti nasconde UI e blocca POST, riattivazione recupera i dati |
| B25–B26 | Creazione Admin con attestazione, password mostrata una volta, challenge fuori dallo storage persistente, cambio obbligatorio e login ordinario; audit BullMQ reale completato |
| E01–E02 | Invito consegnato a Mailpit e accettato nel browser con sessione persistente; reinvio invalida vecchio token, riuso rifiutato, annullamento efficace |
| E03–E04 | Registrazione browser, login bloccato prima della conferma, reinvio e verifica, benvenuto con link corretto; forgot/reset nel browser, vecchia password/token/sessione rifiutati |
| E05 | Link malformati; scadenza effettiva di token verifica/reset nel solo Redis temporaneo, con errore leggibile e nessuna conferma o reset improprio; invito scaduto creato solo nel database temporaneo e rifiutato con 400 |

I primi tentativi hanno anche rilevato errori nello script di collaudo (origine browser non sicura, selezione di preflight OPTIONS, scorciatoia tastiera non valida e attese premature). Sono stati corretti e i casi interessati ricollaudati; non rappresentano difetti lasciati aperti nell’app. La regressione sulle tabelle e i difetti mobile/PDF/benvenuto erano invece applicativi e sono stati corretti nel codice.

## Cosa resta all’utente

- Confermare l’aspetto e l’uso con il proprio browser, i contenuti reali, le immagini S3 precedenti e PDF con tabelle lunghe/titoli Unicode. Lo smoke prova un PDF valido, non tutta la resa grafica.
- Completare la matrice browser a tutti i livelli/ruoli, spostamento Project, thread/risposte/modifica/eliminazione su Project/Section, ripristino revisione con cambio slug, upload da incolla/drop e limiti file, paginazione oltre venti elementi, rinomina tag, descrizioni formattate e default ruolo. I corrispondenti test unitari/DB non sostituiscono questi sottocasi manuali.
- Verificare consegna, logo e link nella propria casella. Mailpit prova il percorso SMTP locale completo, non la consegna attraverso il provider configurato. Nessun indirizzo reale di prova è stato scelto dall’assistente.
- Eseguire le operazioni Git e verificare tutti i cinque job CI sul candidato finale. Nessuna verifica remota del workspace è stata effettuata.

Al termine sono stati rimossi i container/database/Redis/Mailpit di prova e fermati API/frontend di collaudo. Le evidenze e gli upload sintetici restano privati in `.tools/qa/`; l’app e il renderer locali restano avviati.

Non sono stati eseguiti import V1, pulizia/cancellazione degli asset reali, merge in `main` o deployment. La chiusura completa non è dichiarata sulla base di sottocasi parziali.
