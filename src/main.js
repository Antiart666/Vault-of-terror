/**
 * main.js – Vault of Horror
 *
 * Phaser 3 game bootstrap.
 * Style: 8-bit retro pixel art, strong chiaroscuro, 1950s EC Comics aesthetic.
 */

import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene';

const config = {
  type: Phaser.AUTO,
  width: 320,
  height: 240,
  pixelArt: true,         // preserve crisp 8-bit pixels
  backgroundColor: '#000000',
  scene: [GameScene],
};

// eslint-disable-next-line no-new
new Phaser.Game(config);
