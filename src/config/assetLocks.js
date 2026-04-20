/**
 * assetLocks.js
 *
 * Character DNA – Asset Locks for Vault of Horror.
 * These values are the single source of truth for all locked character attributes.
 * Do NOT change a character's locked colour globally; use SurgicalControl to patch
 * only the specific parameter that needs correction.
 *
 * Style: 8-bit retro pixel art, strong chiaroscuro, 1950s EC Comics aesthetic.
 */

const ASSET_LOCKS = {
  /** Dr. Graves */
  DR_GRAVES: {
    /** Tobacco-brown wool coat */
    COAT_COLOR: '#4E3524',
    /** Deep red tie */
    TIE_COLOR: '#8B0000',
    /**
     * LOCKED – Dark-navy trousers.
     * If a sprite renders the wrong pants colour, use SurgicalControl
     * to correct only this parameter – never repaint the whole sprite.
     */
    PANTS_COLOR: '#1A237E',
  },

  /** Gregor */
  GREGOR: {
    /** Dark smoke coat */
    COAT_COLOR: '#1A1A1A',
    /**
     * LOCKED – Black leather gloves.
     * If a sprite renders the wrong gloves colour, use SurgicalControl
     * to correct only this parameter – never repaint the whole sprite.
     */
    GLOVES_COLOR: '#000000',
  },
};

module.exports = { ASSET_LOCKS };
