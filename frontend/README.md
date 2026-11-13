# Calisteo frontend

Applicazione Angular standalone indipendente dal backend Spring Boot.
Angular 22.2, TypeScript strict, signals, Reactive Forms e REST HttpClient.

## Requisiti e avvio

Node supportato: `^22.22.3`, `^24.15.0` oppure `>=26.0.0` (consigliato Node 24 LTS).
Node 25 non e' supportato da Angular CLI. Le dipendenze esatte sono nel lockfile.

Da questa cartella, con Node compatibile:

```powershell
npm ci
npm start
```

Aprire http://localhost:4200. Il backend deve essere avviato separatamente su
http://localhost:8080. `proxy.conf.json` inoltra `/api/**` al backend, senza richiedere
modifiche CORS. Non usare il dev server per la produzione.

Se sul computer e' disponibile soltanto Node 25, e' possibile eseguire la CLI con un
runtime temporaneo compatibile, senza cambiare l'installazione globale:

```powershell
npx --yes node@24 node_modules\@angular\cli\bin\ng.js serve
npx --yes node@24 node_modules\@angular\cli\bin\ng.js build
npx --yes node@24 node_modules\@angular\cli\bin\ng.js test --watch=false
```

Per installare o ripristinare le dipendenze usare `npm ci` con un'installazione
Node compatibile; non ignorare i requisiti engines.

## Comandi

```powershell
npm run build
npm test -- --watch=false
```

La build statica e' in `dist/frontend/browser`. Il progetto non richiede una build Maven.

I test automatici verificano sessione, interceptor, guard, form, preferenze e messaggi
con risposte HTTP simulate. Non sostituiscono il collaudo con il backend reale:
avviare Spring Boot separatamente per verificare login e registrazione end-to-end.

## Struttura

- `src/app/core/auth`: contratti REST, stato sessione, guard.
- `src/app/core/http`: interceptor JWT e mappatura errori backend.
- `src/app/core/preferences.ts` e `core/i18n`: tema, lingua e dizionari tipizzati.
- `src/app/features/public`: presentazione e pagina non trovata.
- `src/app/features/auth`: login e registrazione.
- `src/app/features/area`: pagina iniziale specifica per ruolo.
- `src/app/features/clienti`: elenco clienti dell'amministratore.
- `src/app/shared/ui`: feedback condiviso dei form.
- `src/styles.scss`: layout, design token, quattro palette e modalita' notte.

## Comportamento e limiti

- Home, registrazione e login pubblici. La registrazione crea un CLIENTE ATTIVO e
  rimanda al login: l'API di registrazione non emette un token.
- JWT e dati utente esclusivamente in memoria. Refresh e scadenza richiedono nuovo
  accesso. Logout locale: il backend non offre revoca/logout o refresh.
- L'interceptor invia il JWT solo alle API locali protette, mai al login/registrazione
  o a URL esterni. Le guard non sostituiscono le autorizzazioni backend.
- ATTIVO/IN_SCADENZA accedono; SCADUTO/SOSPESO vedono i messaggi del login tradotti.
- I dati dell'area personale derivano dalla risposta del login, non da endpoint
  profilo inesistenti. L'amministratore puo' consultare i clienti; non sono disponibili
  gestione corsi, schede, modifica utenti o prenotazioni.
- Palette: anonimo arancione, cliente verde, istruttore giallo, amministratore rosso.
  La palette segue la sessione anche sulla home e torna anonima al logout/scadenza.
- Controlli giorno/notte e IT/EN in alto a destra; localStorage conserva solo
  `calisteo.theme` e `calisteo.language`. Nessuna credenziale persistita.
- Tutti i testi UI sono nei dizionari IT/EN; valori enum e payload REST non vengono
  tradotti. Messaggi backend noti mappati a chiavi locali, sconosciuti sostituiti da
  un errore localizzato. Nessun servizio di traduzione esterno.
- Nome e testi pubblici sono provvisori: non vengono inventati contatti, prezzi o risultati.

## API elenco clienti

`GET /api/admin/clienti` richiede un JWT con ruolo `AMMINISTRATORE` e restituisce
solo utenti `CLIENTE`, di qualsiasi stato. Parametri: `pagina` (da 0, default 0),
`dimensione` (1-100, default 10), `ricerca` (facoltativa, massimo 100 caratteri,
ricerca parziale letterale senza distinzione tra maiuscole e minuscole su nome,
cognome o email) e `stato` (facoltativo: `ATTIVO`, `IN_SCADENZA`, `SCADUTO`,
`SOSPESO`). L'interfaccia richiede 10 risultati per pagina.

La risposta contiene `clienti` (ciascuno con `id`, `nome`, `cognome`, `email`,
`stato`), `pagina`, `dimensione`, `totaleElementi` e `totalePagine`. L'ordinamento
e' per cognome, nome e ID, usando l'ordinamento binario di SQLite. Parametri non
validi restituiscono 400, una richiesta non autenticata 401 e un ruolo diverso
dall'amministratore 403.

## Pubblicazione: stesso origin, servizi separati

Servire `dist/frontend/browser` tramite hosting statico/reverse proxy, inoltrando
`/api/` al backend e usando fallback SPA per le altre rotte. Esempio Nginx
da adattare al proprio ambiente (TLS e dominio vanno configurati in infrastruttura):

```nginx
server {
    listen 80;
    root /srv/calisteo/frontend/browser;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

Il frontend resta un artefatto separato; nessun bundle va copiato nelle risorse Spring.
Se si scelgono origin diversi, occorrera' in futuro concordare CORS nel backend:
questa implementazione non lo modifica.
