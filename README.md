# Vault-of-terror
Forsok till spel

## Motor

Spelet kor nu med Phaser 3 i en virtuell canvas pa `284x160` pixlar med `pixelArt: true` och `roundPixels: true` for att behalla en skarp 8-bitarskansla medan kameran skrollar over den bredare kryptan.

Starta lokalt med en enkel webbserver i reporoten:

```bash
python3 -m http.server 4173
```

Oppna sedan `http://localhost:4173` i webblasaren.

## Verktyg

### Skala bakgrunder till 284x160

Installera Pillow och kor sedan:

```bash
python3 -m pip install pillow
python3 tools/resize_assets.py
```

Det nya skriptet i `tools/resize_assets.py` skannar `assets/backgrounds` rekursivt och skalar om alla `.png`-filer till exakt `284x160` med `Image.NEAREST`. Ogiltiga bildfiler hoppas over med felmeddelande i terminalen.

Eller kor det som ett enkelt repo-kommando:

```bash
make resize-assets
```

For en snabb kontroll utan att skriva filer kan du kora:

```bash
make resize-assets-dry-run
```

Vill du hoppa over backupfilerna anvander du:

```bash
python3 tools/resize_assets.py --no-backup
```
