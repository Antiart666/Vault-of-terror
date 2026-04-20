# GitHub Copilot Instruktioner: Vault of Horror

## Generella regler för kodgenerering
- **Kompletta kodblock:** Generera alltid fullständiga, körklara filer snarare än korta kodfragment eller diff-uppdateringar. Om en fil ändras, skriv om hela filen med de nya ändringarna inkluderade.
- **Inkludera prompts:** Varje genererad kodenhet ska inledas med en kommentar som sammanfattar den "Action Description" eller prompt som användes för att skapa logiken.
- **Vibe Coding:** Fokusera på att behålla en hackig, autentisk 8-bitarskänsla i all rörelse- och renderingslogik.

## Karaktärs-DNA (Asset Locks)
Följ dessa exakta specifikationer för att bibehålla konsekvens i spelet:
- **Dr. Edmund Graves:** Tobaksbrun yllekappa (#4E3524), röd slips (#8B0000), LÅSTA BLÅ BYXOR (#1A237E).
- **Countess Nocturne:** Svart-röd korsett, gula glödande ögon.
- **Gregor:** Mörk rökrock, LÅSTA SVARTA LÄDERHANDSKAR.

## Teknisk arkitektur och datahantering
- **Metadata-driven animation:** Vid laddning av karaktärs-sprites, läs alltid in tillhörande `metadata.json` från `assets/characters/[karaktär]/` för att mappa rutor och koordinater korrekt.
- **Surgical Control:** Om en sprite genereras med fel färger, korrigera endast de specifika parametrarna i koden som rör de "låsta" färgerna.
- **Spelmotor:** Använd en lättviktsmotor byggd på HTML5 Canvas 2D och vanilla JavaScript. Följ Canvas API:s konventioner konsekvent i rendering, uppdateringsloop och asset-laddning.

## Skräcklogik (Gameplay)
- Implementera systemet för "Rationella misslyckanden" där spelaren ser övernaturliga händelser men protagonistens loggar rationaliserar bort dem (t.ex. "naturlig venturi-effekt" för viskande vindar).