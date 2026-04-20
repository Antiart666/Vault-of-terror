# Vault of Horror – Copilot Instructions

These are the standing project rules for **Vault of Horror**. Follow them in every
code generation, review, and suggestion task. Rules marked **LOCKED** must never be
overridden.

---

## 1. Visual Style

| Attribute | Value |
|-----------|-------|
| Art style | 8-bit retro pixel art |
| Lighting | Strong chiaroscuro (high-contrast light/shadow) |
| Inspiration | 1950s EC Comics (Tales from the Crypt, Vault of Horror, etc.) |
| Palette | Limited, saturated colours on near-black backgrounds |

- Always render sprites with `pixelArt: true` in Phaser so pixels stay crisp.
- Never apply anti-aliasing or smooth scaling to sprite textures.

---

## 2. Character DNA – Asset Locks

Asset Locks are **immutable design constraints**. A locked attribute must always
render with the exact hex value listed below. If a sprite renders the wrong colour
for a locked attribute, apply **Surgical Control** (see §3) – do NOT repaint the
whole sprite.

The canonical source of truth in code is **`src/config/assetLocks.js`**.

### 2.1 Dr. Graves

| Attribute | Description | Hex | Status |
|-----------|-------------|-----|--------|
| `COAT_COLOR` | Tobacco-brown wool coat | `#4E3524` | locked |
| `TIE_COLOR` | Deep red tie | `#8B0000` | locked |
| `PANTS_COLOR` | Dark-navy trousers | `#1A237E` | **LOCKED** |

> If Dr. Graves' trousers render in the wrong colour, correct **only**
> `PANTS_COLOR` – leave every other attribute untouched.

### 2.2 Gregor

| Attribute | Description | Hex | Status |
|-----------|-------------|-----|--------|
| `COAT_COLOR` | Dark smoke coat | `#1A1A1A` | locked |
| `GLOVES_COLOR` | Black leather gloves | `#000000` | **LOCKED** |

> If Gregor's gloves render in the wrong colour, correct **only**
> `GLOVES_COLOR` – leave every other attribute untouched.

---

## 3. Surgical Control

**Definition:** When a single sprite attribute violates an Asset Lock, patch **only
that one parameter** in the code. Never refactor surrounding attributes, rename
unrelated variables, or repaint other parts of the sprite.

**Workflow:**

1. Identify the specific locked parameter that is wrong (e.g. `pantsColor`).
2. In `CharacterLoader.js`, `applySurgicalControl()` handles this automatically at
   load time – it compares each attribute against `ASSET_LOCKS` and corrects only
   the offending value, logging a warning.
3. If a manual fix is required (e.g. in a metadata file), change only the offending
   hex value – no other lines should differ.

---

## 4. Technical Rules

### 4.1 Character Loading

- Always load characters through **`src/characters/CharacterLoader.js`**.
- `loadCharacter(characterId)` reads `assets/characters/<id>/metadata.json`,
  which is the authoritative frame-mapping source for that character.
- After loading, `applySurgicalControl()` is applied automatically to enforce
  Asset Locks.
- Never hard-code frame indices or colours directly in scene code; always derive
  them from the loaded metadata.

### 4.2 metadata.json Schema

Every character folder must contain a `metadata.json` with this structure:

```jsonc
{
  "character": "<Display Name>",        // must match the ASSET_LOCKS key
  "spritesheet": "<filename>.png",
  "frameWidth": <number>,
  "frameHeight": <number>,
  "animations": {
    "<animKey>": {
      "frames": [<frameIndex>, ...],
      "frameRate": <number>,
      "repeat": <-1 | 0 | n>            // -1 = loop, 0 = play once
    }
  },
  "assetLocks": {
    "<camelCaseKey>": "<#HEX>"          // must match src/config/assetLocks.js
  }
}
```

### 4.3 Game Engine

- Engine: **Phaser 3**
- Bundler: **Webpack 5**
- Tests: **Jest** (`npm test`)
- Resolution: 320 × 240 (native), scaled up via CSS

### 4.4 Adding a New Character

1. Create `assets/characters/<id>/metadata.json` following the schema above.
2. Add the character's Asset Locks to `src/config/assetLocks.js` under a new key.
3. The `normaliseKey()` helper in `CharacterLoader.js` maps the display name to the
   key automatically (e.g. `"Dr. Graves"` → `"DR_GRAVES"`).
4. Write Jest tests in `tests/` covering at least: metadata loading, correct locked
   colours, and Surgical Control behaviour for each locked attribute.

---

## 5. Code Conventions

- Use `module.exports` / `require` (CommonJS) in `src/config/` and `src/characters/`.
- Use ES module `import`/`export` syntax in `src/scenes/` and `src/main.js`.
- Do not add comments unless they explain non-obvious logic or match the style of
  existing comments in the file.
- Hex colour values are always uppercase (e.g. `#4E3524`, not `#4e3524`).
- Never commit secrets, credentials, or API keys.

---

## 6. What Copilot Must Not Do

- **Never change a locked hex value** in `assetLocks.js`, `metadata.json`, or any
  sprite shader/tint parameter without an explicit instruction from the project owner.
- **Never repaint an entire sprite** to fix a single attribute violation – use
  Surgical Control.
- **Never bypass `CharacterLoader`** to access sprite frames directly.
- **Never remove or weaken existing tests** without explicit approval.
