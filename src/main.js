/* Action Description: Starta Vault of Horror med modulbaserad GameState, sju nivaer och en scenhanterare som spelar upp den expanderade spelvarlden i 284x160 pixlar. */

import { LOGICAL_RESOLUTION } from "./worldData.js";
import { VaultStoryScene } from "./sceneHandlers.js";

const statusLabel = document.getElementById("engine-status");

if (!window.Phaser) {
  statusLabel.textContent = "Phaser 3 kunde inte laddas";
  throw new Error("Phaser 3 is required to boot Vault of Horror.");
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game-root",
  width: LOGICAL_RESOLUTION.width,
  height: LOGICAL_RESOLUTION.height,
  backgroundColor: "#140f18",
  pixelArt: true,
  roundPixels: true,
  render: {
    antialias: false,
    pixelArt: true,
    roundPixels: true,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: LOGICAL_RESOLUTION.width,
    height: LOGICAL_RESOLUTION.height,
  },
  scene: [VaultStoryScene],
});