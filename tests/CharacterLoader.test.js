/**
 * CharacterLoader.test.js
 *
 * Tests for:
 *  - loadMetadata: reads metadata.json from the character's asset folder
 *  - applySurgicalControl: corrects only the offending locked-colour parameter
 *  - loadCharacter: end-to-end integration of the above two functions
 */

const path = require('path');
const fs = require('fs');
const { loadCharacter, loadMetadata, applySurgicalControl } =
  require('../src/characters/CharacterLoader');
const { ASSET_LOCKS } = require('../src/config/assetLocks');

// ---------------------------------------------------------------------------
// Helper: build a mock fetch that serves local metadata.json files
// ---------------------------------------------------------------------------
function makeFileFetch(baseDir) {
  return async (url) => {
    const relative = url.replace(/^assets\//, '');
    const filePath = path.resolve(baseDir, 'assets', relative);
    const text = fs.readFileSync(filePath, 'utf8');
    return {
      ok: true,
      status: 200,
      json: async () => JSON.parse(text),
    };
  };
}

const REPO_ROOT = path.resolve(__dirname, '..');
const fileFetch = makeFileFetch(REPO_ROOT);

// ---------------------------------------------------------------------------
// loadMetadata
// ---------------------------------------------------------------------------
describe('loadMetadata', () => {
  test('loads dr-graves metadata.json and returns a parsed object', async () => {
    const data = await loadMetadata('dr-graves', fileFetch);
    expect(data).toMatchObject({
      character: 'Dr. Graves',
      spritesheet: 'dr-graves.png',
    });
    expect(data.animations).toBeDefined();
  });

  test('loads gregor metadata.json and returns a parsed object', async () => {
    const data = await loadMetadata('gregor', fileFetch);
    expect(data).toMatchObject({
      character: 'Gregor',
      spritesheet: 'gregor.png',
    });
    expect(data.animations).toBeDefined();
  });

  test('throws an error when the fetch response is not ok', async () => {
    const badFetch = async () => ({ ok: false, status: 404 });
    await expect(loadMetadata('unknown-character', badFetch)).rejects.toThrow(
      /failed to load metadata/i
    );
  });
});

// ---------------------------------------------------------------------------
// applySurgicalControl
// ---------------------------------------------------------------------------
describe('applySurgicalControl', () => {
  test('does not modify metadata when all locked colours are already correct', () => {
    const metadata = {
      character: 'Dr. Graves',
      assetLocks: {
        coatColor: '#4E3524',
        tieColor: '#8B0000',
        pantsColor: '#1A237E',
      },
    };
    const result = applySurgicalControl(metadata);
    expect(result.assetLocks.pantsColor).toBe('#1A237E');
    expect(result.assetLocks.coatColor).toBe('#4E3524');
    expect(result.assetLocks.tieColor).toBe('#8B0000');
  });

  test('corrects only the pants colour when it is wrong (Surgical Control)', () => {
    const metadata = {
      character: 'Dr. Graves',
      assetLocks: {
        coatColor: '#4E3524',   // correct
        tieColor: '#8B0000',    // correct
        pantsColor: '#FF0000',  // WRONG – should be locked blue
      },
    };
    const result = applySurgicalControl(metadata);

    // Surgical: only pantsColor is corrected.
    expect(result.assetLocks.pantsColor).toBe(ASSET_LOCKS.DR_GRAVES.PANTS_COLOR);
    // Other attributes remain untouched.
    expect(result.assetLocks.coatColor).toBe('#4E3524');
    expect(result.assetLocks.tieColor).toBe('#8B0000');
  });

  test('corrects only the gloves colour when it is wrong for Gregor (Surgical Control)', () => {
    const metadata = {
      character: 'Gregor',
      assetLocks: {
        coatColor: '#1A1A1A',   // correct
        glovesColor: '#FF0000', // WRONG – should be locked black
      },
    };
    const result = applySurgicalControl(metadata);

    expect(result.assetLocks.glovesColor).toBe(ASSET_LOCKS.GREGOR.GLOVES_COLOR);
    expect(result.assetLocks.coatColor).toBe('#1A1A1A');
  });

  test('does not mutate the original metadata object', () => {
    const original = {
      character: 'Dr. Graves',
      assetLocks: { pantsColor: '#FF0000' },
    };
    applySurgicalControl(original);
    // Original should be unchanged.
    expect(original.assetLocks.pantsColor).toBe('#FF0000');
  });

  test('returns metadata unchanged for unknown character', () => {
    const metadata = {
      character: 'Unknown Character',
      assetLocks: { coatColor: '#AABBCC' },
    };
    const result = applySurgicalControl(metadata);
    expect(result).toEqual(metadata);
  });
});

// ---------------------------------------------------------------------------
// loadCharacter (integration)
// ---------------------------------------------------------------------------
describe('loadCharacter', () => {
  test('returns validated metadata for dr-graves with correct locked colours', async () => {
    const data = await loadCharacter('dr-graves', fileFetch);
    expect(data.assetLocks.pantsColor).toBe(ASSET_LOCKS.DR_GRAVES.PANTS_COLOR);
    expect(data.assetLocks.coatColor).toBe(ASSET_LOCKS.DR_GRAVES.COAT_COLOR);
    expect(data.assetLocks.tieColor).toBe(ASSET_LOCKS.DR_GRAVES.TIE_COLOR);
  });

  test('returns validated metadata for gregor with correct locked colours', async () => {
    const data = await loadCharacter('gregor', fileFetch);
    expect(data.assetLocks.glovesColor).toBe(ASSET_LOCKS.GREGOR.GLOVES_COLOR);
    expect(data.assetLocks.coatColor).toBe(ASSET_LOCKS.GREGOR.COAT_COLOR);
  });

  test('metadata includes animation definitions', async () => {
    const data = await loadCharacter('dr-graves', fileFetch);
    expect(data.animations.idle).toBeDefined();
    expect(data.animations.walk).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// ASSET_LOCKS constants
// ---------------------------------------------------------------------------
describe('ASSET_LOCKS constants', () => {
  test('Dr. Graves has the correct locked colours', () => {
    expect(ASSET_LOCKS.DR_GRAVES.COAT_COLOR).toBe('#4E3524');
    expect(ASSET_LOCKS.DR_GRAVES.TIE_COLOR).toBe('#8B0000');
    expect(ASSET_LOCKS.DR_GRAVES.PANTS_COLOR).toBe('#1A237E');
  });

  test('Gregor has the correct locked colours', () => {
    expect(ASSET_LOCKS.GREGOR.COAT_COLOR).toBe('#1A1A1A');
    expect(ASSET_LOCKS.GREGOR.GLOVES_COLOR).toBe('#000000');
  });
});
