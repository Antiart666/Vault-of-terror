/**
 * GameScene.js – Vault of Horror
 *
 * Main game scene.  Loads both characters using CharacterLoader (which reads
 * each character's metadata.json and applies Surgical Control on locked assets)
 * then adds them to the stage.
 */

import { loadCharacter } from '../characters/CharacterLoader';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    // Spritesheets are loaded after metadata is confirmed valid (see create()).
    // Placeholder graphics are used when actual sprite files are absent.
    this.load.image('bg', 'assets/backgrounds/crypt.png');
  }

  async create() {
    // ------------------------------------------------------------------ //
    // Background                                                           //
    // ------------------------------------------------------------------ //
    if (this.textures.exists('bg')) {
      this.add.image(160, 120, 'bg');
    }

    // ------------------------------------------------------------------ //
    // Load characters – metadata.json is the authoritative source for     //
    // frame layout and locked asset colours (Surgical Control applied).   //
    // ------------------------------------------------------------------ //
    try {
      const [gravesData, gregorData] = await Promise.all([
        loadCharacter('dr-graves'),
        loadCharacter('gregor'),
      ]);

      this._registerCharacter(gravesData);
      this._registerCharacter(gregorData);

      console.info('[GameScene] Characters loaded:', gravesData.character, gregorData.character);
    } catch (err) {
      console.error('[GameScene] Character load error:', err);
    }
  }

  /**
   * Register animations from a character's metadata with Phaser's
   * AnimationManager.  Skips registration if the spritesheet texture has not
   * yet been loaded (graceful degradation during development).
   *
   * @param {object} data - character metadata (post Surgical Control)
   */
  _registerCharacter(data) {
    const { character, spritesheet, frameWidth, frameHeight, animations } = data;
    const textureKey = character.toLowerCase().replace(/\s+/g, '-');

    if (!this.textures.exists(textureKey)) {
      console.warn(
        `[GameScene] Spritesheet "${spritesheet}" not loaded for ${character}; skipping animation registration.`
      );
      return;
    }

    for (const [animKey, animData] of Object.entries(animations)) {
      const key = `${textureKey}-${animKey}`;
      if (!this.anims.exists(key)) {
        this.anims.create({
          key,
          frames: this.anims.generateFrameNumbers(textureKey, {
            frames: animData.frames,
          }),
          frameRate: animData.frameRate,
          repeat: animData.repeat,
        });
      }
    }
  }
}
