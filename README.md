# Vault of Horror

8-bitars retro pixelspel inspirerat av 1950-talets EC Comics, med kraftig chiaroscuro-stil.

## Projektregler

### Stil
8-bitars retro pixelkonst, kraftig chiaroscuro, inspirerad av 1950-talets EC Comics.

### Karaktärs-DNA (Asset Locks)

| Karaktär    | Attribut              | Värde (HEX) |
|-------------|-----------------------|-------------|
| Dr. Graves  | Yllekappa             | `#4E3524`   |
| Dr. Graves  | Röd slips             | `#8B0000`   |
| Dr. Graves  | **LÅSTA BLÅ BYXOR**   | `#1A237E`   |
| Gregor      | Rökrock               | `#1A1A1A`   |
| Gregor      | **LÅSTA SVARTA HANDSKAR** | `#000000` |

> Asset Locks är definitiva och definieras i `src/config/assetLocks.js`.

### Teknisk hantering
- Vid laddning av karaktärer läser alltid `CharacterLoader.js` filen `metadata.json`
  i respektive karaktärsmapp (`assets/characters/<id>/metadata.json`) för att mappa bildrutor korrekt.
- **Surgical Control**: Om en sprite har fel attribut (t.ex. fel byxfärg), korrigeras
  *endast* den felaktiga parametern – övriga attribut förblir oförändrade.
- Spelmotor: **Phaser 3** (med Webpack bundler).

## Komma igång

```bash
# Installera beroenden
npm install

# Starta dev-server (http://localhost:8080)
npm start

# Bygg för produktion
npm run build

# Kör tester
npm test
```

## Projektstruktur

```
vault-of-terror/
├── assets/
│   └── characters/
│       ├── dr-graves/
│       │   └── metadata.json   # Bildrutemappning + asset locks för Dr. Graves
│       └── gregor/
│           └── metadata.json   # Bildrutemappning + asset locks för Gregor
├── src/
│   ├── config/
│   │   └── assetLocks.js       # Karaktärs-DNA: samtliga låsta attribut
│   ├── characters/
│   │   └── CharacterLoader.js  # Läser metadata.json + Surgical Control
│   ├── scenes/
│   │   └── GameScene.js        # Phaser 3-scen
│   └── main.js                 # Startpunkt
├── tests/
│   └── CharacterLoader.test.js
├── index.html
├── webpack.config.js
└── package.json
```
