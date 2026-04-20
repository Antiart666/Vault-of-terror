/**
 * CharacterLoader.js
 *
 * Loads a character's spritesheet and animation data by reading the
 * `metadata.json` file located in the character's asset folder.
 *
 * "Surgical Control" rule: if a sprite is rendered with a wrong locked colour
 * (e.g. Dr. Graves' pants), only the specific locked-colour parameter is
 * corrected – no other attribute is touched.
 */

const { ASSET_LOCKS } = require('../config/assetLocks');

/**
 * Load character metadata from the character's asset folder.
 *
 * In the browser the path is resolved relative to the `assets/characters/`
 * directory that is served by the web-server.  In Node (tests) the caller
 * may inject a custom `fetchFn` so the file-system can be read instead.
 *
 * @param {string} characterId  - folder name, e.g. 'dr-graves' or 'gregor'
 * @param {Function} [fetchFn]  - optional override for fetch (used in tests)
 * @returns {Promise<object>}   - parsed metadata object
 */
async function loadMetadata(characterId, fetchFn) {
  const url = `assets/characters/${characterId}/metadata.json`;
  const fn = fetchFn || fetch;
  const response = await fn(url);
  if (!response.ok) {
    throw new Error(
      `CharacterLoader: failed to load metadata for "${characterId}" (${response.status})`
    );
  }
  return response.json();
}

/**
 * Apply Surgical Control: validate that the asset-locked colours in the
 * loaded metadata match the project's Asset Lock constants and patch only
 * the offending parameter if they differ.
 *
 * @param {object} metadata - character metadata loaded from metadata.json
 * @returns {object}        - metadata with locked colours guaranteed correct
 */
function applySurgicalControl(metadata) {
  const locks = ASSET_LOCKS[normaliseKey(metadata.character)];
  if (!locks) {
    return metadata;
  }

  // Work on a shallow copy so the original is not mutated.
  const patched = Object.assign({}, metadata, {
    assetLocks: Object.assign({}, metadata.assetLocks),
  });

  for (const [lockKey, lockValue] of Object.entries(locks)) {
    // Convert SCREAMING_SNAKE to camelCase to match metadata keys.
    const metaKey = toCamelCase(lockKey);

    if (
      patched.assetLocks[metaKey] !== undefined &&
      patched.assetLocks[metaKey] !== lockValue
    ) {
      console.warn(
        `[SurgicalControl] "${metadata.character}": correcting ${metaKey} ` +
          `from "${patched.assetLocks[metaKey]}" to "${lockValue}" (asset lock)`
      );
      // Surgical: patch only this one parameter.
      patched.assetLocks[metaKey] = lockValue;
    }
  }

  return patched;
}

/**
 * Load and validate a character, applying Surgical Control on locked assets.
 *
 * @param {string} characterId  - folder name, e.g. 'dr-graves' or 'gregor'
 * @param {Function} [fetchFn]  - optional fetch override (for testing)
 * @returns {Promise<object>}   - validated metadata ready for the game engine
 */
async function loadCharacter(characterId, fetchFn) {
  const metadata = await loadMetadata(characterId, fetchFn);
  return applySurgicalControl(metadata);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Map a character display name to its ASSET_LOCKS key.
 * e.g. 'Dr. Graves' -> 'DR_GRAVES', 'Gregor' -> 'GREGOR'
 */
function normaliseKey(name) {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Convert SCREAMING_SNAKE_CASE to camelCase.
 * e.g. 'PANTS_COLOR' -> 'pantsColor'
 */
function toCamelCase(str) {
  return str
    .toLowerCase()
    .replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

module.exports = { loadCharacter, loadMetadata, applySurgicalControl };
