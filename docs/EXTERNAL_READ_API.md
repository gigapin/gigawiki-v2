# API esterne di sola lettura

**Data:** 2026-11-04. **Stato:** implementato, verificato e attivato sul database locale; nessun rilascio remoto eseguito.

Implementazione dei [task EXT01–EXT07](GIGAWIKI_V2_TASKS.md#fase-6--api-esterne-di-sola-lettura) completata nel workspace. Questo documento descrive il contratto implementato, le verifiche locali e le operazioni per attivarlo; non certifica un rilascio remoto.

## Obiettivo e confini

Il creatore del wiki può fornire a un'applicazione esterna una API key revocabile per consultare i propri Project selezionati. L'applicazione può essere un sito o una futura interfaccia sviluppata separatamente. La consultazione completa avviene attraversando Project → Section → Page, seguendo la paginazione fino a esaurire ogni elenco; non è previsto un singolo download globale del wiki.

Sono inclusi testi completi, descrizioni, immagini e tag dei contenuti ammessi. Sono esclusi bozze, contenuti privati o restricted, elementi eliminati, revisioni, commenti, preferiti, visite, attività e dati personali. Ricerca, export PDF e un nuovo reader esterno non fanno parte della prima versione.

## Autenticazione e visibilità

La gestione delle chiavi usa la sessione JWT GiGaWiki esistente ed è riservata a Editor/Admin. Ogni utente gestisce esclusivamente le proprie chiavi e può concedere soltanto Project di cui è proprietario, anche se Admin.

Le letture esterne richiedono `Authorization: Bearer <api-key>`. La chiave è un segreto da custodire nel backend dell'applicazione esterna: non va inserita in JavaScript pubblico, URL, log o repository. L'integrazione prevista è backend → GiGaWiki; il browser consulta il backend del sito esterno. Non servono nuove aperture CORS per questo flusso.

Una API key non è un JWT e non autentica alcuna rotta interna, incluse quelle di gestione chiavi. Una sessione JWT da sola non autentica le rotte esterne. Usare un contesto distinto per evitare che il ruolo del titolare faccia scattare bypass Admin.

A ogni richiesta verificare:

- Chiave esistente e non revocata; titolare esistente, ancora Editor/Admin e abilitato all'accesso secondo i controlli account esistenti.
- Project esplicitamente concesso, ancora di proprietà del titolare e non eliminato.
- Subject e Project pubblici e non eliminati; per le risorse discendenti, anche Section pubblica e non eliminata.
- Page pubblica, non eliminata, `restricted=false` e `isDraft=false`. `isDraft` è il criterio di pubblicazione; `publishedAt` è un metadato e non sostituisce tale controllo.
- Appartenenza effettiva di Section e Page al Project richiesto e, negli elenchi per sezione, appartenenza della Page alla Section richiesta.

Questi vincoli valgono indipendentemente da `ENFORCE_CONTENT_ACCESS` e dal ruolo Admin. Vanno applicati a query principali, relazioni e conteggi. Un Subject privato esclude tutti i discendenti. Un Project concesso diventato privato o trasferito non è più leggibile; la concessione non viene assegnata al nuovo proprietario. Un successivo ritorno alle condizioni ammesse rende di nuovo leggibili i contenuti, se la chiave è ancora attiva.

La selezione dei Project non impone che siano già pubblici alla creazione della chiave: i vincoli pubblici si applicano sempre alle letture. Nessun Project futuro viene aggiunto automaticamente. Non è prevista scadenza automatica nella prima versione; per cambiare segreto o concessioni, creare una nuova chiave e revocare la precedente.

## Gestione delle chiavi

Base: `/api/v2/users/me/api-keys`, autenticazione con sessione GiGaWiki.

| Metodo e percorso | Richiesta | Risposta |
|---|---|---|
| `GET /` | Nessun parametro | `200 { apiKeys: ApiKeySummary[] }`, ordine createdAt decrescente e ID come spareggio; include revocate. |
| `GET /projects` | `page`, `limit` | `200 { projects: ApiKeyProject[], total, page, limit }`; selettore paginato dei propri Project non eliminati. |
| `POST /` | `{ name, projectIds }` | `201 { apiKey: ApiKeySummary, secret }`; unico momento in cui il segreto è restituito. |
| `DELETE /:id` | Nessun body | `204`, revoca immediata; ripetere la revoca di una propria chiave resta `204`. |

I percorsi `/` della tabella indicano la base senza slash finale obbligatorio. Il selettore `/projects` restituisce soltanto `id`, `name`, `slug`, ordinati per nome/ID; include Project posseduti anche sotto Subject privati, così le concessioni possono essere preparate prima della pubblicazione. Gli endpoint esterni mantengono sempre tutti i vincoli pubblici.

- `name`: stringa non vuota dopo trim, massimo 100 caratteri; non deve essere univoca.
- `projectIds`: array non vuoto di ID distinti, tutti di proprietà del richiedente e non eliminati. Array vuoto o duplicati → `400`; Project assente o altrui → `404`. Validazione e creazione delle concessioni atomiche.
- `ApiKeySummary`: `id`, `name`, `prefix`, `createdAt`, `revokedAt` nullable, `projectIds`. Date serializzate ISO 8601; `projectIds` contiene le concessioni ancora esistenti, anche se temporaneamente non leggibili.
- L'elenco non restituisce mai `secret` o hash. Nessun recupero del segreto e nessun endpoint di modifica delle concessioni.
- Una chiave sconosciuta o appartenente ad altri restituisce `404` alla revoca; Guest autenticato → `403` sulle operazioni di gestione.

Persistenza: proprietario, nome, prefisso identificativo, hash univoco SHA-256 del segreto casuale di almeno 32 byte, creazione, revoca e relazione esplicita con i Project. Il prefisso identifica la chiave nell'interfaccia ma non è sufficiente per autenticarsi. Eliminazione account → eliminazione chiavi/concessioni; eliminazione Project → eliminazione delle sue concessioni. Non memorizzare né registrare il segreto in chiaro. Oscurare l'header Authorization nei log.

## Endpoint di consultazione

Base: `/api/v2/external`, autenticazione con API key.

| Metodo e percorso | Contenuto | Risposta |
|---|---|---|
| `GET /projects` | Project concessi e ammessi | `{ projects: ExternalProject[], total, page, limit }` |
| `GET /projects/:projectId` | Metadati di un Project | `ExternalProject` |
| `GET /projects/:projectId/sections` | Sezioni ammesse del Project | `{ sections: ExternalSection[], total, page, limit }` |
| `GET /projects/:projectId/sections/:sectionId/pages` | Indice pagine ammesse della sezione | `{ pages: ExternalPageSummary[], total, page, limit }` |
| `GET /projects/:projectId/pages/:pageId` | Contenuto completo di una pagina | `ExternalPage` |

Successi `200` con oggetti diretti, coerenti con le API attuali. Gli ID nei percorsi sono stabili; gli slug sono disponibili per costruire URL nell'applicazione esterna. Le risposte non comprendono strutture complete annidate: ogni lista è attraversabile tramite paginazione.

### DTO pubblici

Definire tipi dedicati in `packages/shared`, con date ISO 8601 sul wire. Le proprietà sotto costituiscono la selezione esplicita dei dati esposti; non serializzare direttamente i modelli Prisma.

| Tipo | Campi |
|---|---|
| `ExternalTag` | `id`, `name` |
| `ExternalImage` | `id`, `url` assoluto |
| `ExternalProject` | `id`, `name`, `slug`, `description` nullable, `descriptionFormat` (`text`/`html`), `image` nullable, `tags`, `subject: { id, name, slug }`, `createdAt`, `updatedAt` |
| `ExternalSection` | `id`, `projectId`, `title`, `slug`, `description` nullable, `descriptionFormat`, `position`, `tags`, `createdAt`, `updatedAt` |
| `ExternalPageSummary` | `id`, `projectId`, `sectionId`, `title`, `slug`, `position`, `tags`, `publishedAt` nullable, `createdAt`, `updatedAt` |
| `ExternalPage` | Tutti i campi di `ExternalPageSummary`, più `contentHtml` |

I tag sono quelli associati alla risorsa restituita, senza ereditarietà o riferimenti ad altre risorse. Non includere proprietari, autori, email, permessi amministrativi, cronologia, hash, path del filesystem o credenziali storage.

Il contenuto pagina viene convertito tramite `wikiHTML` di `wiki-content/server`, che gestisce contenuti Tiptap e HTML esistenti e applica la sanificazione. Le descrizioni HTML vanno sanificate con `sanitizeContent`; quelle `text` restano testo semplice. Non introdurre un secondo renderer. Immagini inline restano nell'HTML con URL assoluti degli asset caricati, preservando tabelle, codice e formattazione supportata.

La politica di lettura degli asset esistente resta pubblica; questo lavoro non introduce nuovi endpoint di upload o download privato. I collegamenti interni nell'HTML conservano i riferimenti originali: il client esterno può mapparli ai propri percorsi usando gli slug dei DTO. Nessuna riscrittura automatica verso un dominio esterno non ancora definito. Il client applica i propri stili di lettura all'HTML sanificato.

### Paginazione e ordinamento

Tutte le liste di consultazione accettano `page` e `limit`: interi positivi, default rispettivamente 1 e 20, massimi `page=1000000` e `limit=100`. Parametri invalidi → `400`. `total` conta soltanto le risorse ammesse dalla chiave e dai vincoli pubblici. Una pagina oltre la fine restituisce lista vuota e metadati validi, senza errore.

Ordinare Project per `name ASC, id ASC`, Section e Page per `position ASC, id ASC`. Una risorsa padre inesistente o non ammessa restituisce `404`, mentre un padre ammesso senza figli restituisce lista vuota. Un Project o una Section pubblici possono comparire anche senza pagine pubblicate.

Ogni elenco riflette i dati correnti: non viene garantito uno snapshot comune tra richieste successive mentre il wiki viene modificato. L'app esterna segue le pagine fino a esaurimento e usa gli ID per identificare le risorse.

### Errori e comportamento HTTP

Il formato normalizzato effettivo, condiviso con le API interne, è `{ error: string, code: string, details?: unknown }`. Esempio: `{ "error": "Invalid API key", "code": "UNAUTHORIZED" }`. La bozza iniziale indicava un envelope annidato: il contratto è stato allineato a `normalizeError` senza cambiare le risposte delle API esistenti.

| Stato | Condizione |
|---|---|
| `400` | Parametri o body non validi. |
| `401` | Credenziale richiesta mancante/invalida, chiave revocata o titolare non più abilitato. |
| `403` | Sessione valida senza ruolo Editor/Admin nella gestione chiavi. |
| `404` | Risorsa inesistente, non concessa, non pubblica o fuori gerarchia; nessuna distinzione che riveli risorse nascoste. |
| `429` | Rate limit esistente: 100 richieste/minuto secondo la configurazione attuale per IP; nessun nuovo contatore scritto sulle chiavi. |
| `500` | Errore interno senza dettagli sensibili. |

L'accesso esterno offre solo GET; eventuali HEAD automatiche di Fastify devono applicare gli stessi controlli e non avere body. Gli altri metodi non vengono registrati. Impostare `Cache-Control: private, no-store` per impedire cache condivise di risposte autenticate. Nessuna chiamata alle letture esistenti che incrementano visite; nessun aggiornamento di View, Activity, Page, Project o contatori last-used durante la consultazione.

## Esempio di integrazione

Gli esempi richiedono un backend aggiornato e la nuova migrazione applicata. Credenziali e ID sono placeholder.

Creazione della chiave dalla sessione GiGaWiki:

```http
POST /api/v2/users/me/api-keys
Authorization: Bearer <session-jwt>
Content-Type: application/json

{ "name": "Sito documentazione", "projectIds": ["project-id"] }
```

Consultazione dal backend esterno, con segreto presente soltanto nell'ambiente server:

```js
async function readWiki(path, page = 1) {
  const url = new URL(`/api/v2/external/${path}`, process.env.GIGAWIKI_URL)
  url.searchParams.set('page', String(page))
  url.searchParams.set('limit', '100')
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.GIGAWIKI_API_KEY}` },
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`GiGaWiki HTTP ${response.status}`)
  return response.json()
}
```

Percorso: elencare i Project, per ciascuno elencare tutte le Section, per ciascuna elencare tutte le Page e richiederne il dettaglio. Incrementare `page` finché `page * limit >= total`, usando i metadati di ogni elenco. Gestire `401` richiedendo al proprietario una nuova chiave; gestire `404` rimuovendo la risorsa non più disponibile; evitare cicli immediati di retry sui `429` e rispettare l'eventuale header Retry-After.

La revoca usa `DELETE /api/v2/users/me/api-keys/<id>` dalla sessione GiGaWiki: dalla richiesta successiva la vecchia chiave deve restituire `401`.

## Impostazioni e verifiche di accettazione

La pagina “API e integrazioni” è disponibile solo a Editor/Admin e contiene elenco, creazione e revoca con conferma. Il selettore carica tutti i propri Project non eliminati, anche oltre la prima pagina. Mostrare nome, prefisso, Project, creazione e stato delle chiavi. La creazione mostra il segreto in un pannello copiabile una sola volta; chiuderlo o lasciare la pagina lo elimina dallo stato transitorio. Non salvare il segreto in localStorage o nella cache delle query. Documentare dove custodirlo e quali contenuti verranno esposti.

Prima di dichiarare completata l'implementazione:

- Verificare su PostgreSQL temporaneo migrazione, vincoli e cascata; nessun segreto in chiaro.
- Provare flusso sessione → creazione → consultazione completa → revoca → `401`, mantenendo funzionante il login JWT esistente.
- Coprire chiavi errate, account eliminato, cambio ruolo, revoca ripetuta, chiavi altrui, Project trasferito e creazione su Project non posseduti.
- Ripetere esclusione di antenati privati/eliminati, Page private/restricted/in bozza/eliminate e incoerenze di gerarchia, con titolare Editor/Admin e `ENFORCE_CONTENT_ACCESS` true/false. Verificare filtri su liste, conteggi e dettagli.
- Attraversare più pagine di Project, Section e Page; verificare spareggi di posizione, liste vuote, pagina oltre fine e query invalide.
- Verificare HTML sanificato, immagini, tabelle, codice, descrizioni text/html e assenza di dati personali o amministrativi.
- Confrontare View/Activity/contenuti prima e dopo le letture; verificare rigetto della API key sulle API interne, incluse tutte le scritture.
- Verificare nell'interfaccia copia iniziale, perdita del segreto alla chiusura, revoca, errori, selezione multipagina e blocco Guest su accesso diretto.
- Eseguire typecheck, lint e suite pertinenti; riportare risultati effettivi nei documenti. Il rollout richiederà backup, applicazione della nuova migrazione e rilascio del codice aggiornato; nessuna migrazione o pubblicazione è stata eseguita nella fase documentale.


## Attivazione e comandi di verifica

La migrazione `20261104000000_external_read_api` aggiunge soltanto `api_keys` e `api_key_projects`, relativi indici e foreign key; non modifica i contenuti del wiki. Nessuna nuova variabile di ambiente è richiesta. `gwk_` distingue i segreti API dai JWT; ogni segreto contiene 32 byte casuali, l'hash salvato è SHA-256 e il prefisso visibile è lungo 12 caratteri.

Per attivare la funzionalità nell'ambiente di destinazione:

1. Eseguire un backup PostgreSQL dell'ambiente scelto e verificarne il ripristino su un database separato. Conservare il backup in un percorso privato; non inserirlo nei documenti o nel repository.
2. Installare le dipendenze previste dal lockfile, compilare shared e rigenerare Prisma. Applicare le migrazioni al database di destinazione esplicitamente selezionato; non usare reset o seed.
3. Compilare e riavviare API/frontend con la configurazione abituale. Accedere come Editor/Admin e aprire **Settings → API and integrations** (`/settings/api-keys`).
4. Creare la chiave, selezionare almeno un proprio Project e copiare il segreto nel backend esterno; verificare elenco Project e dettaglio pagina. Se non appare un contenuto, controllare pubblicazione, restricted e visibilità pubblica di tutti gli antenati.
5. Verificare la revoca su una chiave di prova: la richiesta successiva deve restituire `401`. Per ruotare una chiave, crearne una nuova con gli stessi Project, aggiornare il backend esterno e revocare la vecchia.

Comandi dalla root, dopo backup e selezione esplicita di `DATABASE_URL` per l'ambiente corretto:

```sh
./bin/pnpm --filter shared build
./bin/pnpm --filter gigawiki-v2-api exec prisma generate
./bin/pnpm --filter gigawiki-v2-api exec prisma migrate deploy
./bin/pnpm turbo build
```

Le integrazioni vanno invece eseguite **esclusivamente** con `DATABASE_URL` rivolto a un PostgreSQL temporaneo chiamato `gigawiki_test`, come descritto in [DATABASE_TESTS.md](DATABASE_TESTS.md):

```sh
./bin/pnpm --filter gigawiki-v2-api test:external:db
./bin/pnpm --filter web exec vitest run --config vitest.config.mjs tests/api-keys.test.mjs
```

### Esiti locali del 4 novembre 2026

- Nove migrazioni applicate da zero a PostgreSQL 16 temporaneo senza volumi persistenti, inclusa la nuova migrazione; database dell'app non utilizzato.
- 18 test di integrazione esterna superati: flusso chiave/lettura/revoca, hash, isolamento tra account, bypass Admin escluso, policy globale attiva/disattiva, esclusione dei contenuti e conteggi, gerarchie incoerenti, paginazione, HTML/Tiptap, immagini/tabelle/codice, assenza di scritture a visite/attività/contenuti e cancellazioni a cascata.
- 31 integrazioni PostgreSQL preesistenti superate: 8 API, 3 Settings, 9 parità/concorrenza, 11 incrementi funzionali.
- 357 test API ordinari e 260 frontend superati; tra i frontend, 8 nuovi casi su gestione chiavi, copia iniziale, assenza del segreto nelle cache, selettore multipagina, revoca, errori, cambio account e uscita dalla pagina.
- `./bin/pnpm turbo typecheck lint build` superato (15 task, 6 da cache). Restano i warning preesistenti console API, React Compiler/TanStack Table, Browserslist, dimensione bundle e pg; jsdom segnala una navigazione documentale non implementata in una prova preesistente.
- Suite PostgreSQL esterna aggiunta al job CI `test-api`; nessuna esecuzione CI remota, operazione Git o pubblicazione in questa sessione. Collaudo con browser reale e attivazione nell'ambiente di destinazione non eseguiti; la UI è coperta da Testing Library/jsdom.


### Attivazione sul database locale del 4 novembre 2026

Risolto l'errore di creazione chiavi dovuto alla tabella `api_keys` assente (Prisma P2021). Backup privato `.tools/backups/20261104-155059-api-keys/database.dump`, ripristinato con successo su PostgreSQL 16 temporaneo prima dell'intervento. Applicata `20261104000000_external_read_api` al database locale `gigawiki` su localhost:5434: tutte le nove migrazioni risultano applicate. Creazione chiave e concessione Project verificata con Prisma in transazione annullata, senza lasciare chiavi di prova; API health 200. Nessun reset/seed o rilascio remoto. Per creare la propria chiave ricaricare Settings → API and integrations; non occorre ripetere la migrazione sul database locale aggiornato.
