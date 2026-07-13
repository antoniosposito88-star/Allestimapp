# Theater Manager

Webapp statica in HTML, CSS e JavaScript puro per la gestione di spettacoli, sale e risorse di un teatro.

## Versione App (Android, iOS, macOS, Windows)

Il progetto e configurato per usare:

- Capacitor per Android e iOS.
- Electron per desktop su macOS e Windows.

### Requisiti

- Node.js 20+
- npm 10+
- Android Studio (per Android)
- Xcode (per iOS, solo su macOS)

### Installazione dipendenze

```bash
npm install
```

### Build web locale usata da mobile/desktop

```bash
npm run build:web
```

## Android

Prima volta (una sola volta):

```bash
npm run cap:add:android
```

Apri il progetto Android Studio con sincronizzazione assets web:

```bash
npm run android
```

Da Android Studio genera APK/AAB per Play Store.

## iOS

Prima volta (una sola volta):

```bash
npm run cap:add:ios
```

Apri il progetto Xcode con sincronizzazione assets web:

```bash
npm run ios
```

Da Xcode genera archivio IPA per App Store Connect/TestFlight.

## macOS e Windows

Esegui l'app desktop in sviluppo:

```bash
npm run desktop:dev
```

Build installer desktop:

```bash
npm run desktop:build:mac
npm run desktop:build:win
```

I pacchetti generati vengono salvati in `release/`.

### Pipeline automatica (GitHub Actions)

E disponibile il workflow `Desktop Build` in `.github/workflows/desktop-build.yml`.

- Avvio manuale: da GitHub vai su Actions > Desktop Build > Run workflow.
- Avvio automatico: push di un tag in formato `v*` (esempio `v1.0.0`).

Output:

- Artifact macOS: DMG
- Artifact Windows: EXE (NSIS)

Gli installer vengono pubblicati come artifact del job e scaricabili dalla pagina run del workflow.

### Release automatica su GitHub

Quando fai push di un tag versione in formato `v*` (esempio `v1.0.0`), il workflow:

- Esegue build macOS e Windows
- Crea/aggiorna automaticamente una GitHub Release del tag
- Allega come asset gli installer `.dmg` e `.exe`
- Genera note release automatiche

Esempio pubblicazione:

```bash
git tag v1.0.0
git push origin v1.0.0
```

### Firma codice e notarizzazione (consigliato)

Il workflow supporta firma automatica degli installer usando GitHub Secrets.

Secrets supportati:

- `CSC_LINK`: certificato base64 o URL file certificato (fallback generale)
- `CSC_KEY_PASSWORD`: password certificato generale
- `WIN_CSC_LINK`: certificato Windows (preferito per build Windows)
- `WIN_CSC_KEY_PASSWORD`: password certificato Windows
- `APPLE_ID`: Apple ID per notarizzazione macOS
- `APPLE_APP_SPECIFIC_PASSWORD`: app-specific password Apple
- `APPLE_TEAM_ID`: Team ID Apple Developer

Se i secrets non sono configurati, la pipeline continua a produrre build non firmate.

## Note operative

- Ogni modifica alla web app va ricompilata e sincronizzata con `npm run cap:sync` prima di build mobile.
- Le cartelle native `android/` e `ios/` vengono generate al primo `cap add`.
- Se cambi icona/splash, aggiorna gli asset e poi riesegui `npm run cap:sync`.

## Avvio

Apri `index.html` con Safari. Non sono richiesti build, server o dipendenze esterne.

## Funzioni principali

- Calendario giorno, settimana, mese e anno.
- Creazione spettacoli con nome, data, ora, durata, sala e colore personalizzato.
- Gestione risorse per categorie: macchinisti, sicurezza, maschere, attori, sedie, articoli di scena, tavoli.
- Visualizzazione degli impegni di ogni risorsa con data, orario, sala e spettacolo collegato.
- Visualizzazione degli impegni di ogni sala con spettacoli ospitati e risorse assegnate.
- Periodi di indisponibilita per risorse e sale con data/ora di inizio e fine.
- Controllo conflitti: la stessa sala o la stessa risorsa non possono essere usate in eventi sovrapposti.
- Database locale nel browser con IndexedDB e fallback localStorage.
- Esportazione e importazione JSON per backup.
- Gestione anagrafica delle sale.
- Sezione Guida con capitoli sull'utilizzo dell'applicativo.

## Note

I dati restano nel browser e nel profilo utente in cui la webapp viene aperta. Per spostarli su un altro Mac o browser, usa `Dati > Esporta JSON` e poi `Importa JSON`.
