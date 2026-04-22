/* Action Description: Bygg en scenhanterare for Vault of Horror som laddar de nya bakgrunderna, styr rumsoverganger mellan sju nivaer, later Edmund mata morkret inom 50 pixlar och uppratthaller hans 32 px-hojd samt lasa bla byxor #1A237E. */

import { GameState } from "./gameState.js";
import {
  CLUE_DEFINITIONS,
  LOGICAL_RESOLUTION,
  ROOM_DEFINITIONS,
  ROOM_INTERACTION_RADIUS,
  STORY_LEVELS,
  getNextRoomId,
} from "./worldData.js";

const statusLabel = document.getElementById("engine-status");
const logline = document.getElementById("logline");
const storyPanel = document.getElementById("story-panel");
const storyKicker = document.getElementById("story-kicker");
const storyTitle = document.getElementById("story-title");
const storyBody = document.getElementById("story-body");
const storyChoices = document.getElementById("story-choices");
const storyHint = document.getElementById("story-hint");
const clueStatus = document.getElementById("clue-status");
const clueDetail = document.getElementById("clue-detail");
const reasonStatus = document.getElementById("reason-status");
const STORY_PANEL_VARIANTS = ["death", "death-stake", "death-latin", "death-proof", "death-logic"];
const STORY_PANEL_IMPACT_CLASS = "story-panel--impact";

const ROTATION_DIRECTIONS = ["south", "south-east", "east", "north-east", "north", "north-west", "west", "south-west"];
const GRAVES_LOCKED_HEIGHT = 52;
const CHARACTER_LOCKS = {
  "dr-edmund-graves": {
    displayName: "Dr. Edmund Graves",
    metadataPath: "./assets/characters/dr-edmund-graves/metadata.json",
    assetPath: "./assets/characters/dr-edmund-graves",
    controller: "player",
    speed: 24,
    lockedDisplayHeight: GRAVES_LOCKED_HEIGHT,
    animationSets: {
      idle: {
        path: "./assets/characters/dr-edmund-graves/animations/Breathing_Idle-0100b63a",
        frameCount: 4,
        frameDuration: 220,
      },
      walk: {
        path: "./assets/characters/dr-edmund-graves/animations/animation-8a1ee03f",
        frameCount: 6,
        frameDuration: 135,
      },
    },
    lockedColors: {
      coat: "#4E3524",
      tie: "#8B0000",
      trousers: "#1A237E",
    },
  },
  "countess-nocturne": {
    displayName: "Countess Nocturne",
    metadataPath: "./assets/characters/countess-nocturne/metadata.json",
    assetPath: "./assets/characters/countess-nocturne",
    controller: "ambient",
    speed: 0,
    lockedDisplayHeight: 50,
    animationSets: {
      idle: {
        path: "./assets/characters/countess-nocturne/animations/Breathing_Idle-44d0fa75",
        frameCount: 4,
        frameDuration: 260,
      },
    },
    lockedColors: {
      corsetShadow: "#1A0C12",
      corsetHighlight: "#8B0000",
      eyes: "#FFD400",
    },
  },
  gregor: {
    displayName: "Gregor",
    metadataPath: "./assets/characters/gregor/Gregor_Mnsklig_form_Utmrglad_Peter_Cushing-struktu (1)/metadata.json",
    assetPath: "./assets/characters/gregor/Gregor_Mnsklig_form_Utmrglad_Peter_Cushing-struktu (1)",
    controller: "stalker",
    speed: 12,
    lockedDisplayHeight: 60,
    triggerRadius: 90,
    hoverRadius: 30,
    lockedColors: {
      coat: "#2A2A2A",
      gloves: "#111111",
    },
  },
};

class CharacterActor {
  constructor(scene, definition) {
    this.scene = scene;
    this.id = definition.id;
    this.controller = definition.controller;
    this.speed = definition.speed;
    this.lockedDisplayHeight = definition.lockedDisplayHeight;
    this.triggerRadius = definition.triggerRadius ?? 0;
    this.hoverRadius = definition.hoverRadius ?? 0;
    this.wanderPhase = definition.wanderPhase ?? 0;
    this.animationKeys = definition.animationKeys;
    this.rotationFrames = definition.rotationFrames;
    this.lockedColors = definition.lockedColors;
    this.position = new Phaser.Math.Vector2(definition.spawn.x, definition.spawn.y);
    this.origin = new Phaser.Math.Vector2(definition.spawn.x, definition.spawn.y);
    this.motion = "idle";
    this.facing = definition.defaultFacing ?? "south";
    this.activeAnimationKey = null;
    this.fallbackTextureKey = ensureFallbackTexture(scene, this.id, this.lockedColors);
    this.sprite = scene.add.sprite(this.position.x, this.position.y, this.resolveTextureKey()).setOrigin(0.5, 1);
    this.applyLockedHeight();
  }

  destroy() {
    this.sprite.destroy();
  }

  update(delta, context) {
    if (this.controller === "player") {
      this.updatePlayer(delta, context.intent, context.walkBounds);
    } else if (this.controller === "stalker") {
      this.updateStalker(delta, context.protagonist, context.walkBounds);
    } else {
      this.updateAmbient();
    }

    this.syncSprite();
  }

  updatePlayer(delta, intent, walkBounds) {
    const direction = normalizeAxis(intent.horizontal, intent.vertical);
    const distance = this.speed * (delta / 1000);
    this.position.x = Phaser.Math.Clamp(this.position.x + direction.x * distance, walkBounds.left, walkBounds.right);
    this.position.y = Phaser.Math.Clamp(this.position.y + direction.y * distance, walkBounds.top, walkBounds.bottom);
    this.setMotion(direction.x !== 0 || direction.y !== 0 ? "walk" : "idle");
    if (direction.x !== 0 || direction.y !== 0) {
      this.facing = resolveFacing(direction.x, direction.y, this.facing);
    }
  }

  updateAmbient() {
    this.setMotion("idle");
    this.position.x = this.origin.x;
    this.position.y = this.origin.y + Math.sin(this.scene.time.now / 700 + this.wanderPhase) * 2;
  }

  updateStalker(delta, protagonist, walkBounds) {
    if (!protagonist) {
      this.updateAmbient();
      return;
    }

    const deltaSeconds = delta / 1000;
    const dx = protagonist.position.x - this.position.x;
    const dy = protagonist.position.y - this.position.y;
    const distance = Math.hypot(dx, dy);

    if (distance <= this.triggerRadius && distance > this.hoverRadius) {
      const directionX = dx / distance;
      const directionY = dy / distance;
      this.position.x = Phaser.Math.Clamp(this.position.x + directionX * this.speed * deltaSeconds, walkBounds.left, walkBounds.right);
      this.position.y = Phaser.Math.Clamp(this.position.y + directionY * this.speed * deltaSeconds, walkBounds.top, walkBounds.bottom);
      this.facing = resolveFacing(directionX, directionY, this.facing);
      this.setMotion("walk");
    } else {
      const homeDx = this.origin.x - this.position.x;
      const homeDy = this.origin.y - this.position.y;
      const homeDistance = Math.hypot(homeDx, homeDy);
      if (homeDistance > 1) {
        this.position.x += (homeDx / homeDistance) * this.speed * 0.4 * deltaSeconds;
        this.position.y += (homeDy / homeDistance) * this.speed * 0.4 * deltaSeconds;
      } else {
        this.position.x = this.origin.x;
        this.position.y = this.origin.y + Math.sin(this.scene.time.now / 480) * 2;
      }
      this.setMotion("idle");
    }
  }

  setMotion(nextMotion) {
    if (this.motion === nextMotion) {
      return;
    }

    this.motion = nextMotion;
  }

  resolveAnimationKey() {
    return this.animationKeys[this.motion]?.[this.facing] ?? null;
  }

  resolveTextureKey() {
    const animationKey = this.resolveAnimationKey();
    if (animationKey) {
      const animation = this.scene.anims.get(animationKey);
      return animation?.frames?.[0]?.textureKey ?? this.rotationFrames[this.facing] ?? this.fallbackTextureKey;
    }

    return this.rotationFrames[this.facing] ?? this.fallbackTextureKey;
  }

  applyLockedHeight() {
    const source = this.sprite.texture.getSourceImage();
    const sourceHeight = source?.height ?? this.sprite.height ?? this.lockedDisplayHeight;
    const scale = this.lockedDisplayHeight / sourceHeight;
    this.sprite.setScale(scale);
  }

  syncSprite() {
    const animationKey = this.resolveAnimationKey();
    if (animationKey) {
      if (this.activeAnimationKey !== animationKey || !this.sprite.anims.isPlaying) {
        this.sprite.play(animationKey, true);
        this.activeAnimationKey = animationKey;
      }
    } else {
      if (this.sprite.anims.isPlaying) {
        this.sprite.anims.stop();
      }
      this.activeAnimationKey = null;
      this.sprite.setTexture(this.resolveTextureKey());
    }

    this.applyLockedHeight();
    this.sprite.setPosition(Math.round(this.position.x), Math.round(this.position.y));
    this.sprite.setDepth(Math.round(this.position.y));
  }
}

export class VaultStoryScene extends Phaser.Scene {
  constructor() {
    super("vault-story");
    this.gameState = new GameState();
    this.roomSprites = [];
    this.characterActors = [];
    this.currentRoom = null;
    this.currentInteractables = null;
    this.dialogueSprites = [];
    this.storyPanelLocked = false;
  }

  preload() {
    statusLabel.textContent = "Laddar slottets nivaer...";

    for (const room of Object.values(ROOM_DEFINITIONS)) {
      this.load.image(room.background.key, encodeURI(room.background.path));
    }

    this.loadCharacterAssets();
  }

  create() {
    this.input.keyboard.preventDefault = true;
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.cameras.main.setRoundPixels(true);
    this.hideStoryPanel();

    this.enterRoom(this.gameState.currentRoomId);
  }

  update(_time, delta) {
    if (!this.currentRoom) {
      return;
    }

    const intent = this.readIntent();
    const protagonist = this.getProtagonist();
    const walkBounds = this.currentRoom.walkBounds ?? { left: 20, right: 258, top: 94, bottom: 144 };

    for (const actor of this.characterActors) {
      actor.update(delta, { intent, protagonist, walkBounds });
    }

    if (this.currentRoom.type === "cinematic") {
      this.updateCinematicRoom();
      return;
    }

    this.updateInteractiveRoom(protagonist);
  }

  loadCharacterAssets() {
    for (const [id, locks] of Object.entries(CHARACTER_LOCKS)) {
      this.load.json(`${id}-metadata`, encodeURI(locks.metadataPath));
      for (const direction of ROTATION_DIRECTIONS) {
        this.load.image(`${id}-rotation-${direction}`, encodeURI(`${locks.assetPath}/rotations/${direction}.png`));
      }

      for (const [motion, definition] of Object.entries(locks.animationSets ?? {})) {
        for (const direction of ROTATION_DIRECTIONS) {
          for (let index = 0; index < definition.frameCount; index += 1) {
            const frameKey = `${id}-${motion}-${direction}-${index}`;
            const framePath = `${definition.path}/${direction}/frame_${String(index).padStart(3, "0")}.png`;
            this.load.image(frameKey, encodeURI(framePath));
          }
        }
      }
    }
  }

  enterRoom(roomId) {
    this.clearRoom();
    this.currentRoom = this.gameState.enterRoom(roomId);
    this.createBackground();
    this.createRoomOverlay();
    this.characterActors = this.currentRoom.actors.map((actorConfig) => this.createCharacterActor(actorConfig));
    this.currentInteractables = this.createInteractables(this.currentRoom);
    logline.textContent = this.currentRoom.entryText;
    this.updateHudText();
    this.updateReasonHud();
    this.updateClueHud();

    if (this.currentRoom.type === "cinematic") {
      this.openCinematicChoiceScene(this.currentRoom);
    }
  }

  clearRoom() {
    for (const object of this.roomSprites) {
      object.destroy();
    }
    this.roomSprites = [];
    this.clearDialogueOverlay();
    this.hideStoryPanel();

    for (const actor of this.characterActors) {
      actor.destroy();
    }
    this.characterActors = [];
  }

  createBackground() {
    const background = this.add.image(0, 0, this.currentRoom.background.key).setOrigin(0, 0);
    background.setDisplaySize(LOGICAL_RESOLUTION.width, LOGICAL_RESOLUTION.height);
    background.setDepth(-50);
    this.roomSprites.push(background);

    if (this.currentRoom.tint) {
      const tint = this.add.rectangle(
        LOGICAL_RESOLUTION.width / 2,
        LOGICAL_RESOLUTION.height / 2,
        LOGICAL_RESOLUTION.width,
        LOGICAL_RESOLUTION.height,
        this.currentRoom.tint,
        0.08,
      );
      tint.setDepth(-45);
      this.roomSprites.push(tint);
    }
  }

  createRoomOverlay() {
    return;
  }

  createCharacterActor(actorConfig) {
    const locks = CHARACTER_LOCKS[actorConfig.id];
    const metadata = this.cache.json.get(`${actorConfig.id}-metadata`) ?? {};
    metadata.paletteLocks = {
      ...(metadata.paletteLocks ?? {}),
      ...locks.lockedColors,
    };
    const animationKeys = {};

    for (const [motion, definition] of Object.entries(locks.animationSets ?? {})) {
      animationKeys[motion] = {};
      for (const direction of ROTATION_DIRECTIONS) {
        const frameKeys = [];
        for (let index = 0; index < definition.frameCount; index += 1) {
          const key = `${actorConfig.id}-${motion}-${direction}-${index}`;
          if (this.textures.exists(key)) {
            applyNearestFilter(this, key);
            frameKeys.push(key);
          }
        }

        if (frameKeys.length) {
          const animationKey = `${actorConfig.id}-${motion}-${direction}`;
          createDirectionalAnimation(this, animationKey, frameKeys, definition.frameDuration ?? 200);
          animationKeys[motion][direction] = animationKey;
        }
      }
    }

    const rotationFrames = {};
    for (const direction of ROTATION_DIRECTIONS) {
      const key = `${actorConfig.id}-rotation-${direction}`;
      if (this.textures.exists(key)) {
        applyNearestFilter(this, key);
        rotationFrames[direction] = key;
      }
    }

    return new CharacterActor(this, {
      id: actorConfig.id,
      controller: actorConfig.controller ?? metadata.controller ?? locks.controller,
      speed: metadata.speed ?? locks.speed,
      lockedDisplayHeight: actorConfig.displayHeight ?? locks.lockedDisplayHeight,
      spawn: { x: actorConfig.x, y: actorConfig.y },
      defaultFacing: actorConfig.defaultFacing ?? metadata.defaultFacing ?? "south",
      wanderPhase: actorConfig.wanderPhase ?? metadata.wanderPhase ?? 0,
      triggerRadius: locks.triggerRadius,
      hoverRadius: locks.hoverRadius,
      animationKeys,
      rotationFrames,
      lockedColors: metadata.paletteLocks,
    });
  }

  createInteractables(room) {
    const roomTask = room.task ?? null;
    const protagonistSpawn = room.actors.find((actor) => actor.id === "dr-edmund-graves") ?? null;
    const interactables = {
      entrance: protagonistSpawn
        ? createHotspotMarker(this, {
          x: Math.max(18, protagonistSpawn.x - 10),
          y: protagonistSpawn.y - 10,
          width: 26,
          height: 14,
          label: "IN",
          fillColor: 0x244761,
          strokeColor: 0x7fc5ff,
          labelColor: "#d8f1ff",
        })
        : null,
      task: roomTask?.point
        ? createHotspotMarker(this, {
          x: roomTask.point.x,
          y: roomTask.point.y,
          width: 22,
          height: 14,
          label: "E",
          fillColor: roomTask.color ?? 0xd6bc6b,
          strokeColor: 0xf3d67d,
          labelColor: "#fff1c3",
        })
        : null,
      exit: room.exitPoint
        ? createHotspotMarker(this, {
          x: room.exitPoint.x,
          y: room.exitPoint.y - 4,
          width: 28,
          height: 14,
          label: "UT",
          fillColor: 0x8b0000,
          strokeColor: 0xff9b9b,
          labelColor: "#ffe0e0",
        })
        : null,
    };

    if (interactables.entrance) {
      this.roomSprites.push(interactables.entrance.container);
    }
    if (interactables.task) {
      this.roomSprites.push(interactables.task.container);
    }
    if (interactables.exit) {
      this.roomSprites.push(interactables.exit.container);
    }

    return interactables;
  }

  readIntent() {
    if (this.isStoryPanelOpen()) {
      return { horizontal: 0, vertical: 0 };
    }

    return {
      horizontal: (this.cursors.right.isDown || this.wasd.right.isDown ? 1 : 0) - (this.cursors.left.isDown || this.wasd.left.isDown ? 1 : 0),
      vertical: (this.cursors.down.isDown || this.wasd.down.isDown ? 1 : 0) - (this.cursors.up.isDown || this.wasd.up.isDown ? 1 : 0),
    };
  }

  updateCinematicRoom() {
    statusLabel.textContent = `${this.currentRoom.title}: Valj hur Edmund tolkar scenen`;
  }

  updateInteractiveRoom(protagonist) {
    if (this.isStoryPanelOpen()) {
      return;
    }

    const flags = this.gameState.getRoomFlags();
    const roomTask = this.currentRoom.task ?? null;
    const nearTask = !flags.taskCompleted && protagonist && isNearPoint(protagonist.position, roomTask?.point, roomTask?.radius ?? ROOM_INTERACTION_RADIUS);
    const nearExit = protagonist && isNearPoint(protagonist.position, this.currentRoom.exitPoint, ROOM_INTERACTION_RADIUS);
    this.updateHotspotVisibility(nearTask, nearExit, flags, roomTask);

    const currentLevel = this.gameState.getCurrentLevel();
    if (nearTask && roomTask) {
      statusLabel.textContent = `${currentLevel.title}: ${roomTask.prompt}`;
    } else if (nearExit && flags.door_unlocked) {
      statusLabel.textContent = `${currentLevel.title}: ${this.currentRoom.exitPrompt}`;
    } else if (nearExit) {
      statusLabel.textContent = `${currentLevel.title}: Door locked`;
    } else {
      const progress = this.gameState.getProgress();
      statusLabel.textContent = `${currentLevel.title}: Rum ${progress.observedRooms}/${progress.totalRooms} rationaliserade`;
    }

    if (!Phaser.Input.Keyboard.JustDown(this.interactKey)) {
      return;
    }

    if (nearTask && roomTask) {
      this.openTaskChoiceScene(this.currentRoom, roomTask);
      return;
    }

    if (nearExit && !flags.door_unlocked) {
      logline.textContent = this.currentRoom.lockedDoorText;
      return;
    }

    if (nearExit && flags.door_unlocked) {
      const nextRoom = this.gameState.advanceToNextRoom();
      if (nextRoom) {
        this.enterRoom(nextRoom.id);
      } else {
        this.gameState.storyComplete = true;
        statusLabel.textContent = `${this.currentRoom.title}: Slutstrid initierad`;
        logline.textContent = this.currentRoom.finalText ?? "Loggbok: Den sista rationella forklaringen har forbrukats.";
      }
    }
  }

  openCinematicChoiceScene(room) {
    const obstacle = room.obstacle ?? null;
    if (obstacle && !this.gameState.isObstacleCleared(room.id)) {
      this.openObstacleScene(room, obstacle, () => this.openCinematicChoiceScene(room));
      return;
    }

    const choices = buildCinematicChoices(room).map((choice) => ({
      label: choice.label,
      onSelect: () => {
        this.gameState.observeRoom();
        logline.textContent = choice.logline;
        this.showStoryOutcome({
          kicker: room.title,
          title: choice.responseTitle ?? room.welcomeOverlay?.title ?? room.title,
          body: choice.response,
          buttonLabel: choice.buttonLabel ?? (getNextRoomId(room.id) ? "Vidare in i eländet" : "Låt ridån falla"),
          onContinue: () => {
            const nextRoom = this.gameState.advanceToNextRoom();
            if (nextRoom) {
              this.enterRoom(nextRoom.id);
              return;
            }

            this.gameState.storyComplete = true;
            statusLabel.textContent = `${room.title}: Berättelsen avslutad`;
            logline.textContent = choice.logline ?? room.finalText ?? room.rationalization;
            this.hideStoryPanel();
          },
        });
      },
    }));

    this.showStoryChoices({
      kicker: room.title,
      title: room.welcomeOverlay?.title ?? room.title,
      body: room.welcomeOverlay?.message ?? room.entryText,
      choices,
      hint: room.welcomeOverlay?.prompt ?? "Välj hur Edmund väljer fel med största möjliga självförtroende.",
    });
  }

  openTaskChoiceScene(room, roomTask) {
    const obstacle = roomTask.obstacle ?? null;
    if (obstacle && !this.gameState.isObstacleCleared(room.id)) {
      this.openObstacleScene(room, obstacle, () => this.openTaskChoiceScene(room, roomTask));
      return;
    }

    const rawChoices = buildRoomChoices(room, roomTask, this.gameState.getCollectedClues());
    const exploreAllChoices = room.id !== "gregor-lair";
    const seenChoices = this.gameState.getSeenChoices(room.id);
    const choices = rawChoices.map((choice, index) => ({
      label: exploreAllChoices && seenChoices.includes(`${room.id}-choice-${index}`)
        ? `${choice.label} [provad]`
        : choice.label,
      onSelect: () => {
        const choiceId = `${room.id}-choice-${index}`;
        if (exploreAllChoices) {
          this.gameState.markChoiceSeen(choiceId, room.id);
        }

        const exploredCount = exploreAllChoices ? this.gameState.getSeenChoices(room.id).length : 0;
        const allChoicesExplored = exploreAllChoices ? exploredCount >= rawChoices.length : false;
        const completesTask = choice.completesTask ?? (!exploreAllChoices || allChoicesExplored);
        const marksStoryComplete = choice.storyComplete ?? false;

        if (completesTask) {
          this.gameState.completeRoomTask();
        }
        if (marksStoryComplete) {
          this.gameState.storyComplete = true;
          statusLabel.textContent = `${room.title}: Edmund overlever slutstriden`;
        }

        const collectedClue = completesTask ? this.collectRoomClue(room, roomTask) : null;
        logline.textContent = choice.logline ?? roomTask.completionText ?? room.rationalization;
        this.showStoryOutcome({
          kicker: room.title,
          title: choice.responseTitle ?? (choice.speaker ? `${choice.speaker}` : room.title),
          body: collectedClue
            ? `${choice.response}\n\nLedtrad sakerställd: ${collectedClue.title}. ${collectedClue.summary}`
            : choice.response,
          buttonLabel: choice.buttonLabel
            ?? (choice.retryRoom
              ? "Forsok striden igen"
              : choice.advanceToNextRoom
                ? "Till Countess"
                : exploreAllChoices && !allChoicesExplored
                  ? "Tillbaka till fler dåliga idéer"
                  : "Återgå till rummet"),
          variant: choice.panelVariant ?? "default",
          onContinue: () => {
            if (choice.retryRoom) {
              this.enterRoom(room.id);
              return;
            }

            if (choice.advanceToNextRoom) {
              const nextRoom = this.gameState.advanceToNextRoom();
              if (nextRoom) {
                this.enterRoom(nextRoom.id);
                return;
              }
            }

            if (exploreAllChoices && !allChoicesExplored) {
              this.openTaskChoiceScene(room, roomTask);
              return;
            }

            this.hideStoryPanel();
          },
        });
      },
    }));

    this.showStoryChoices({
      kicker: room.title,
      title: roomTask.sceneTitle ?? room.title,
      body: roomTask.scenePrompt ?? room.entryText,
      choices,
      hint: exploreAllChoices
        ? `Välj Edmunds nästa felslut. Provade svar: ${seenChoices.length}/${rawChoices.length}.`
      : "Välj Edmunds nästa felslut.",
    });
  }

  openObstacleScene(room, obstacle, onCleared) {
    const choices = obstacle.options.map((option) => ({
      label: option.label,
      onSelect: () => {
        if (option.correct) {
          this.showStoryOutcome({
            kicker: obstacle.title,
            title: "Edmund Graves",
            body: `${option.outcome}\n\n— ${obstacle.countessReaction}`,
            buttonLabel: "Undersök vidare",
            onContinue: () => {
              this.gameState.clearRoomObstacle(room.id);
              onCleared();
            },
          });
        } else {
          const remainingReason = this.gameState.decreaseReason(20);
          this.updateReasonHud();

          if (this.gameState.isMadness()) {
            this.openMadnessGameOver();
            return;
          }

          this.showStoryOutcome({
            kicker: obstacle.title,
            title: "Fel Metod",
            body: `${option.outcome}\n\n— ${obstacle.countessReaction}\n\nReasonPoints kvar: ${remainingReason}/100`,
            buttonLabel: "Försök igen (-20)",
            variant: "death",
            onContinue: () => {
              this.openObstacleScene(room, obstacle, onCleared);
            },
          });
        }
      },
    }));

    this.showStoryChoices({
      kicker: room.title,
      title: obstacle.title,
      body: obstacle.description,
      choices,
      hint: "Välj Edmunds rationella lösning på det irrationella problemet.",
    });
  }

  openMadnessGameOver() {
    this.gameState.storyComplete = true;
    this.showStoryChoices({
      kicker: "GAME OVER",
      title: "Madness",
      body: "Dr. Edmund Graves har rationaliserat sig själv rakt in i psykologiskt haveri. Förnuftet är slut, mörkret applåderar.",
      choices: [
        {
          label: "Starta om från början",
          onSelect: () => {
            this.gameState = new GameState();
            this.enterRoom(this.gameState.currentRoomId);
          },
        },
      ],
      hint: "ReasonPoints nådde 0.",
    });
    this.setStoryPanelVariant("death");
    statusLabel.textContent = "GAME OVER: Madness";
    logline.textContent = "Loggbok: Kliniskt omdöme förbrukat.";
  }

  showStoryChoices({ kicker, title, body, choices, hint }) {
    this.setStoryPanelVariant("default");
    storyPanel.hidden = false;
    storyKicker.textContent = kicker;
    storyTitle.textContent = title;
    storyBody.textContent = body;
    storyHint.textContent = hint ?? "";
    storyChoices.replaceChildren();

    for (const choice of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "story-choice";
      button.textContent = choice.label;
      button.addEventListener("click", choice.onSelect, { once: true });
      storyChoices.append(button);
    }
  }

  showStoryOutcome({ kicker, title, body, buttonLabel, onContinue, variant = "default" }) {
    this.showStoryChoices({
      kicker,
      title,
      body,
      choices: [
        {
          label: buttonLabel,
          onSelect: onContinue,
        },
      ],
      hint: "",
    });
    this.setStoryPanelVariant(variant);
  }

  hideStoryPanel() {
    this.setStoryPanelVariant("default");
    storyPanel.hidden = true;
    storyChoices.replaceChildren();
    storyHint.textContent = "";
  }

  isStoryPanelOpen() {
    return !storyPanel.hidden;
  }

  updateHotspotVisibility(nearTask, nearExit, flags, roomTask) {
    if (this.currentInteractables?.task) {
      setHotspotMarkerState(this.currentInteractables.task, {
        fillColor: roomTask?.color ?? 0xd6bc6b,
        strokeColor: 0xf3d67d,
        active: nearTask,
        visible: !flags.taskCompleted,
      });
    }

    if (this.currentInteractables?.exit) {
      setHotspotMarkerState(this.currentInteractables.exit, {
        fillColor: 0x8b0000,
        strokeColor: 0xff9b9b,
        active: nearExit,
        visible: true,
        locked: !flags.door_unlocked,
        pulse: flags.door_unlocked,
        pulseTime: this.time.now,
      });
    }

    if (this.currentInteractables?.entrance) {
      setHotspotMarkerState(this.currentInteractables.entrance, {
        fillColor: 0x244761,
        strokeColor: 0x7fc5ff,
        active: false,
        visible: true,
      });
    }
  }

  setStoryPanelVariant(variant) {
    const appliedVariant = variant ?? "default";
    for (const knownVariant of STORY_PANEL_VARIANTS) {
      storyPanel.classList.remove(`story-panel--${knownVariant}`);
      storyKicker.classList.remove(`story-kicker--${knownVariant}`);
      storyTitle.classList.remove(`story-title--${knownVariant}`);
    }

    if (appliedVariant !== "default") {
      storyPanel.classList.add(`story-panel--${appliedVariant}`);
      storyKicker.classList.add(`story-kicker--${appliedVariant}`);
      storyTitle.classList.add(`story-title--${appliedVariant}`);
    }

    storyPanel.classList.remove(STORY_PANEL_IMPACT_CLASS);
    if (appliedVariant.startsWith("death")) {
      void storyPanel.offsetWidth;
      storyPanel.classList.add(STORY_PANEL_IMPACT_CLASS);
    }
  }

  updateDialogueOverlay(nearTask, roomTask, flags) {
    if (!roomTask?.dialogue?.length || flags.taskCompleted) {
      this.clearDialogueOverlay();
      return;
    }

    const currentStep = this.gameState.getDialogueStep();
    if (!nearTask && currentStep === 0) {
      this.clearDialogueOverlay();
      return;
    }

    const lineIndex = Math.max(0, Math.min(currentStep, roomTask.dialogue.length - 1));
    const line = roomTask.dialogue[lineIndex];
    const promptText = currentStep < roomTask.dialogue.length - 1
      ? "[E] Fortsatt samtalet"
      : "[E] Avsluta samtalet";

    this.renderDialogueOverlay(line.speaker, line.text, promptText);
  }

  progressTaskDialogue(roomTask) {
    const currentStep = this.gameState.getDialogueStep();
    if (currentStep < roomTask.dialogue.length - 1) {
      this.gameState.advanceDialogue();
      const nextLine = roomTask.dialogue[this.gameState.getDialogueStep()];
      this.renderDialogueOverlay(nextLine.speaker, nextLine.text, this.gameState.getDialogueStep() < roomTask.dialogue.length - 1 ? "[E] Fortsatt samtalet" : "[E] Avsluta samtalet");
      return;
    }

    this.gameState.completeRoomTask();
    logline.textContent = roomTask.completionText ?? this.currentRoom.rationalization;
    this.clearDialogueOverlay();
  }

  renderDialogueOverlay(speaker, text, prompt) {
    this.clearDialogueOverlay();

    const panel = this.add.rectangle(142, 124, 252, 46, 0x10070d, 0.9).setDepth(130);
    const border = this.add.rectangle(142, 124, 252, 46).setStrokeStyle(1, 0xc5a86a, 0.85).setDepth(131);
    const speakerText = this.add.text(24, 104, speaker, {
      fontFamily: "Georgia",
      fontSize: "10px",
      fontStyle: "bold",
      color: "#f3d6b3",
    }).setDepth(132);
    const lineText = this.add.text(24, 116, text, {
      fontFamily: "Georgia",
      fontSize: "8px",
      color: "#f6e8d5",
      wordWrap: { width: 232 },
      lineSpacing: 2,
    }).setDepth(132);
    const promptText = this.add.text(24, 142, prompt, {
      fontFamily: "Georgia",
      fontSize: "8px",
      color: "#c5a86a",
    }).setDepth(132);

    this.dialogueSprites = [panel, border, speakerText, lineText, promptText];
  }

  clearDialogueOverlay() {
    for (const sprite of this.dialogueSprites) {
      sprite.destroy();
    }
    this.dialogueSprites = [];
  }

  updateHudText() {
    const level = STORY_LEVELS.find((entry) => entry.id === this.currentRoom.levelId);
    const clueCount = this.gameState.getCollectedClues().length;
    statusLabel.textContent = `${level.title}: ${this.currentRoom.title} (${clueCount}/${Object.keys(CLUE_DEFINITIONS).length} ledtrådar)`;
  }

  updateReasonHud() {
    if (!reasonStatus) {
      return;
    }

    const reason = this.gameState.getReasonPoints();
    reasonStatus.textContent = `${reason} / 100 rationella poäng`;
  }

  getProtagonist() {
    return this.characterActors.find((actor) => actor.id === "dr-edmund-graves") ?? null;
  }

  collectRoomClue(room, roomTask) {
    const clueId = roomTask?.clueId;
    if (!clueId || !this.gameState.collectClue(clueId)) {
      this.updateClueHud();
      return null;
    }

    this.updateClueHud();
    return CLUE_DEFINITIONS[clueId] ?? null;
  }

  updateClueHud() {
    const collected = this.gameState.getCollectedClues();
    const clueEntries = collected
      .map((clueId) => CLUE_DEFINITIONS[clueId])
      .filter(Boolean);

    clueStatus.textContent = `${clueEntries.length} / ${Object.keys(CLUE_DEFINITIONS).length} säkrade`;
    clueDetail.textContent = clueEntries.length
      ? clueEntries.map((clue) => clue.title).join(" | ")
      : "Edmund saknar ännu bevis för vad Gregor egentligen är.";
  }
}

function createHotspotMarker(scene, { x, y, width, height, label, fillColor, strokeColor, labelColor }) {
  const halo = scene.add.rectangle(0, 0, width + 8, height + 8, fillColor, 0.08).setStrokeStyle(2, strokeColor, 0.35);
  const core = scene.add.rectangle(0, 0, width, height, fillColor, 0.18).setStrokeStyle(1, strokeColor, 0.7);
  const text = scene.add.text(0, 0, label, {
    fontFamily: "Courier New",
    fontSize: "9px",
    fontStyle: "bold",
    color: labelColor,
  }).setOrigin(0.5);
  const container = scene.add.container(x, y, [halo, core, text]).setDepth(84);

  return { container, halo, core, label: text };
}

function setHotspotMarkerState(marker, { fillColor, strokeColor, active, visible, locked = false, pulse = false, pulseTime = 0 }) {
  const baseAlpha = visible ? (active ? 0.28 : locked ? 0.07 : 0.14) : 0.02;
  const strokeAlpha = visible ? (active ? 0.95 : locked ? 0.25 : 0.58) : 0.1;
  const labelAlpha = visible ? (active ? 1 : locked ? 0.45 : 0.82) : 0.2;
  const pulseFactor = pulse ? (Math.sin(pulseTime / 180) + 1) * 0.5 : 0;
  const scale = active ? 1.08 : pulse ? 1 + pulseFactor * 0.12 : 1;
  const haloAlpha = active ? 0.12 : pulse ? 0.06 + pulseFactor * 0.12 : 0.05;

  marker.core.setFillStyle(fillColor, baseAlpha);
  marker.core.setStrokeStyle(1, strokeColor, strokeAlpha);
  marker.halo.setFillStyle(fillColor, haloAlpha);
  marker.halo.setStrokeStyle(2, strokeColor, strokeAlpha * 0.8);
  marker.label.setAlpha(labelAlpha);
  marker.container.setScale(scale);
}


function buildCinematicChoices(room) {
  if (room.id === "countess-intro") {
    return [
      {
        label: "Låt Countess presentera jakten",
        response: "Välkomna, små atomer. Idag följer vi Dr. Edmund Graves, en man som tror att han kan bota ondskan med en rejäl dos kinin.",
        logline: "Loggbok: Jag har accepterat uppdraget. Gregor ska undersökas, avfärdas och vid behov spetsas med all den värdighet han själv verkar sakna.",
      },
      {
        label: "Begär bakgrunden utan krumbukter",
        response: "Edmund har räknat ut att Gregor är en vampyr. Han missade att speglarna här begick självmord för länge sedan när de fick se husets invånare i arbete.",
        logline: "Loggbok: Gregor uppvisar enligt uppgift alla klassiska vampyrtecken, vilket gör mig misstänksam eftersom inget här hittills haft vett att vara klassiskt.",
      },
      {
        label: "Fråga om slottets rykte",
        response: "Byborna säger att slottet andas. Jag säger dålig isolering, drag i stenmurarna och en landsbygd med aktiv fantasi.",
        logline: "Loggbok: Slottets rykte vilar på folktro, dålig isolering och människor med för mycket fritid. En sund man borde kunna överleva det värre än så här.",
      },
      {
        label: "Be om Countess personliga åsikt om Edmund",
        response: "Han försöker mäta svarta hål med ett måttband av trä. Jag gav honom rum 13 enbart för att se hans ansikte ge upp symmetri.",
        logline: "Loggbok: Countess roar sig med att irritera mig. Jag noterar detta som dåligt bordsskick, inte demonologi.",
      },
    ];
  }

  if (room.id === "road-to-castle") {
    return [
      {
        label: "Anteckna observationer (Kallt förnuft)",
        response: "Loggbok: Dimman beror på temperaturinversion. Snyftningarna i skogen är rävar med halsfluss.",
        logline: "Loggbok: Dimman beror på temperaturinversion. Snyftningarna i skogen är rävar med halsfluss.",
      },
      {
        label: "Analysera de flygande varelserna",
        response: "En flygande fisk? Slutsats: En ovanligt spänstig sparv täckt av alger.",
        logline: "Loggbok: Flygande fisk är fortfarande ett sämre antagande än misslyckad fågelskådning.",
      },
      {
        label: "Kommentera kuskens plötsliga mutation",
        response: "Kusken har tre extra leder i nacken. Troligen en lokal form av reumatism.",
        logline: "Loggbok: Kusken lider av lokal reumatism och en djupt beklaglig hållning.",
      },
      {
        label: "Notera vägens skick",
        response: "Hjulen roterar mot klockan medan vi åker framåt. Ett rent mekaniskt fenomen.",
        logline: "Loggbok: Vägen förolämpar mekaniken, men jag skyller tills vidare på lera.",
      },
    ];
  }

  if (room.id === "castle-courtyard") {
    return [
      {
        label: "Analysera skuggorna",
        response: "Att statyn precis blinkade är en biverkning av det billiga vinet på tåget.",
        logline: "Loggbok: Skuggor som beter sig illa är fortfarande bara skuggor.",
      },
      {
        label: "Identifiera den märkliga doften",
        response: "Det luktar salt och ångest. Troligen en ovanligt stor och bortglömd ansjovis-beställning.",
        logline: "Loggbok: Ett bergsslott ska inte lukta hamn, men dålig logistik är ännu rimligare än undergång.",
      },
      {
        label: "Undersök brunnens blå sken",
        response: "Blått ljus? En klassisk fosforescerande algreaktion. Jag borde skriva en artikel.",
        logline: "Loggbok: Självlysande brunnar är ovärdiga men inte omöjliga.",
      },
      {
        label: "Kritisera arkitekturen",
        response: "Slottet är byggt av fryst hat, vilket enligt periodiska systemet inte finns. Alltså är det kalksten.",
        logline: "Loggbok: Byggnaden förolämpar fysiken men förblir sannolikt kalksten.",
      },
    ];
  }

  if (room.id === "countess-epilogue") {
    return [
      {
        label: "Låt Countess fälla sista repliken",
        response: "Edmund Graves överlevde för att han var för trångsynt för att dö. Han kallar numera kosmiska fasor för statisk elektricitet och sover gott i sin ignorans.",
        logline: room.finalText ?? room.rationalization,
        buttonLabel: "Ridå",
      },
      {
        label: "Fråga om Edmunds öde var rättvist",
        response: "Rättvist? I det här slottet? Han kom hit för att dräpa en legend och överlevde bara för att han var för trångsynt för att dö. Det är det ultimata straffet – att leva i en värld man tror man förstår.",
        logline: "Loggbok: Countess använder ordet rättvisa som andra använder gift. Det förklarar hennes humör, om inte hennes moral.",
        buttonLabel: "Ridå",
      },
      {
        label: "Fråga vad som händer med Gregor nu",
        response: "Gregor är numera en intressant fläck på golvet och en fotnot i en glömd gudoms dagbok. Han kommer att återuppstå nästa gång någon blandar ihop marinbiologi med svartkonst. Det händer oftare än man tror.",
        logline: "Loggbok: Gregor är reducerad till en fläck med dåligt eftermäle. Medicinen står märkligt handfallen inför just den diagnosen.",
        buttonLabel: "Ridå",
      },
      {
        label: "Countess tackar spelaren (på sitt sätt)",
        response: "Tack för att ni tittade på. Det har varit... uthärdligt. Gå nu, innan jag bestämmer mig för att ni är mer intressanta som illustrationer än som åskådare. Adjö, ni små mätbara varelser. Håll fönstren stängda – det drar från avgrunden ikväll.",
        logline: "Loggbok: Countess avslutar kvällen som om allt detta vore kultur. Jag noterar främst bristen på hyfs och den oväntat höga dödligheten.",
        buttonLabel: "Ridå",
      },
    ];
  }

  return [
    {
      label: "Fortsätt med stelt förnuft",
      response: room.rationalization,
      logline: room.rationalization,
    },
    {
      label: "Anteckna allt med överdriven självkänsla",
      response: `Loggbok: ${room.entryText}`,
      logline: `Loggbok: ${room.entryText}`,
    },
  ];
}

function buildRoomChoices(room, roomTask, collectedClues = []) {
  if (room.id === "castle-hall") {
    return [
      {
        label: "Fråga Gregor om han är vampyren",
        responseTitle: "Gregor",
        response: "Sir, jag har varken budgeten eller garderoben för det.",
        logline: roomTask.completionText,
      },
      {
        label: "Kommentera hans bleka uppsyn",
        responseTitle: "Edmund Graves",
        response: "Ni ser ut som en läkare som beställt en vampyr och fått fel leverans.",
        logline: roomTask.completionText,
      },
      {
        label: "Kräv raka svar om vem han tjänar",
        responseTitle: "Gregor",
        response: "Något som gör Dracula till en dussinfigur i en dålig dockteater.",
        logline: "Loggbok: Gregor passar dåligt som vampyr och oroväckande bra som underhuggare åt något som borde ha stannat på havets botten.",
      },
      {
        label: "Kritisera inredningen inför Gregor",
        responseTitle: "Edmund Graves",
        response: "Dör era gäster av estetisk chock snarare än blodförlust?",
        logline: "Loggbok: Inredningen utgör ett aktivt angrepp på smak, syn och civiliserat uppförande. Det är nästan värre än vampyrism.",
      },
    ];
  }

  if (room.id === "dining-room") {
    return [
      {
        label: "Undersök glasen efter blodspår",
        responseTitle: "Edmund Graves",
        response: "Inte blod. Bara mörkt vin och stank av fiskig saltlake. Oförskämt!",
        logline: "Loggbok: Serveringen styrker inte vampyrteorin. Spåren pekar mot havslukt, brådska och något rituellt snarare än något blodsugande.",
      },
      {
        label: "Notera Gregors gasbesvär",
        responseTitle: "Edmund Graves",
        response: "Patienten rapar upp en grön tentakel-dimma. Ordinera bikarbonat. Gregor ser sårad ut men medger att det lindrar tillfälligt.",
        logline: roomTask.completionText,
      },
      {
        label: "Muttra om bristande arbetsmoral",
        responseTitle: "Edmund Graves",
        response: "Inte en enda dramatisk blodpöl. Gregor är en usel vampyr.",
        logline: "Loggbok: Ju längre detta pågår, desto mindre liknar Gregor en vampyr och desto mer liknar jag en man som valt fel yrkesdag.",
      },
      {
        label: "Fråga om menyn innehåller något 'levande'",
        responseTitle: "Gregor",
        response: "Vi serverar mest saker som har gett upp hoppet. Smaka på soppan, den är gjord på jod.",
        logline: "Loggbok: Menyn hade fått vilken läkare som helst att ringa efter hjälp, men inte den sortens hjälp som bär vitlök eller kors.",
      },
    ];
  }

  if (room.id === "library") {
    return [
      {
        label: "Sök efter vampyrblod i genealogin",
        responseTitle: "Edmund Graves",
        response: "Fullt av skulder och havsresor. Den här familjen var mer intresserad av bläckfiskar än vampyrer.",
        logline: roomTask.completionText,
      },
      {
        label: "Fokusera på de kosmiska noteringarna",
        responseTitle: "Gregor",
        response: "Stjärnor under världen? Djupt opraktiskt, sir. Jag har försökt säga det till familjen i åratal utan större framgång.",
        logline: "Loggbok: Dokumenten pekar bort från kistor och mot något äldre, blötare och betydligt sämre för min sinnesfrid.",
      },
      {
        label: "Försök behålla professionell värdighet",
        responseTitle: "Edmund Graves",
        response: "Jag kom hit för huggtänder, inte för ett arkiv som luktar tång. Gregor svarar med en suck som låter hundra år gammal.",
        logline: "Loggbok: Jag kom hit för huggtänder och får i stället marin släktforskning. Universum uppvisar återigen en oförlåtlig brist på fokus.",
      },
      {
        label: "Hitta en bok som faktiskt verkar vettig",
        responseTitle: "Edmund Graves",
        response: "Sidorna består av tång och texten flyttar på sig. Hela universum är ett tryckfel!",
        logline: "Loggbok: Ett bibliotek där texten flyttar på sig bör stängas, brännas eller åtminstone få indraget statsbidrag.",
      },
    ];
  }

  if (room.id === "gallery-corridor") {
    return [
      {
        label: "Läs plaketten som bevismaterial",
        responseTitle: "Loggbok",
        response: "Heraldiken föreställer en arg bläckfisk. Ovetenskapligt!",
        logline: roomTask.completionText,
      },
      {
        label: "Kritisera porträttens uppsyn",
        responseTitle: "Edmund Graves",
        response: "Varför har den där greven gälar? Han behöver en kirurg, inte rödvin.",
        logline: "Loggbok: Släktens porträtt avslöjar att dåligt blod inte alltid betyder vampyrism. Ibland betyder det bara generationer av katastrofal avel.",
      },
      {
        label: "Följ ledtråden mot släktens mörka gren",
        responseTitle: "Gregor",
        response: "De led av kollektiv färgblindhet och dålig smak. Gälarna hjälpte inte heller, om ni frågar mig, vilket ni tyvärr gjorde.",
        logline: "Loggbok: Heraldiken pekar mindre mot fladdermöss och mer mot skaldjur med storhetsvansinne. Detta är en ovälkommen utveckling.",
      },
      {
        label: "Konfrontera ett porträtt direkt",
        responseTitle: "Edmund Graves",
        response: "Sluta stirra! Er nässtruktur tyder på degeneration.",
        logline: "Loggbok: Porträtten ser sjuka ut nog att kräva kirurgi, men tekniskt sett är de fortfarande färg på duk och därmed under min värdighet att frukta.",
      },
    ];
  }

  if (room.id === "laboratory") {
    return [
      {
        label: "Stabilisera retorten med precision",
        responseTitle: "Edmund Graves",
        response: "Behållaren lugnar sig. Vetenskapen har fortfarande auktoritet.",
        logline: roomTask.completionText,
      },
      {
        label: "Identifiera innehållet med irritation",
        responseTitle: "Loggbok",
        response: "Liknar inget jag skulle ordinera en levande patient. Möjligen en död krabba.",
        logline: "Loggbok: Innehållet i retorterna talar emot vampyrteorin och emot all anständig laboratoriepraxis. Jag känner mig personligen förolämpad av kemin.",
      },
      {
        label: "Medge att en vampyr hade varit enklare att hantera",
        responseTitle: "Edmund Graves",
        response: "Pålar är lättare än marinbiologi. Jag har alltid hatat fisk.",
        logline: "Loggbok: En enkel vampyr hade varit semester jämfört med detta. Jag saknar redan den tid då problemet kunde lösas med trä och latin.",
      },
      {
        label: "Försök ställa en diagnos på slottets 'sjukdom'",
        responseTitle: "Gregor",
        response: "Amputera västra tornet omedelbart? Om det hjälper mot min huvudvärk, doktor, ska jag personligen hämta sågen.",
        logline: "Loggbok: Om ett hus kan få en diagnos, så lider detta av avancerad arkitektonisk galenskap med metastaser i varje torn.",
      },
    ];
  }

  if (room.id === "catacombs") {
    return [
      {
        label: "Pressa Gregor om de viskande rösterna",
        responseTitle: "Gregor",
        response: "De ber inte om blod, doktor. De vill ha lydnad och saltvatten. De vill ha en värld som sjunker till rätt nivå. Vampyrer vore nästan trösterika nu.",
        logline: roomTask.completionText,
      },
      {
        label: "Insistera på att allt pekar på vampyrism",
        responseTitle: "Gregor",
        response: "Ni håller fast vid huggtänder som ett barn vid en filt. Tyvärr för oss båda är detta mer tentakler än tänder. Det är dags att växa upp, doktor.",
        logline: "Loggbok: Gregor hånar vampyrteorin med en mans trötta säkerhet som redan vet att sanningen är löjligt mycket värre.",
      },
      {
        label: "Tvinga varelsen till räkenskap (Saltet)",
        responseTitle: "Loggbok",
        response: "Edmund strör salt. Gregor snyftar: '45 812 korn... alla hånfullt kubiska!'",
        logline: "Loggbok: Saltet framkallar ett räkneutbrott så våldsamt att jag för ett ögonblick känner ömhet för matematikens disciplinära möjligheter.",
      },
      {
        label: "Fråga om namnet på herren han fruktar",
        responseTitle: "Gregor",
        response: "Cthulhu. Där, nu är kvällen förstörd ordentligt.",
        logline: "Loggbok: Gregor uttalar till slut namnet Cthulhu, vilket inte förekommer i någon seriös läkarbok och därför naturligtvis är mycket oroande.",
      },
    ];
  }

  if (room.id === "gregor-lair") {
    const requiredClues = ["brine", "ledger", "heraldry", "solvent", "name"];
    const missingClues = requiredClues.filter((clueId) => !collectedClues.includes(clueId));
    return [
      {
        label: "Rusa fram med pålen (Fel metod)",
        responseTitle: "Död Genom Billig Gotik",
        response: "Edmund kastar sig fram, men pålen sjunker in i Gregors bröst som om han vore gjord av varm mjukost. Ingen dör. 'Det där,' gurglar Gregor, 'var faktiskt ganska oförskämt gjort'.",
        logline: "Loggbok: Pålen misslyckades så grundligt att jag nästan skäms postumt. Gregor är uppenbarligen immun mot billig gotik.",
        completesTask: false,
        retryRoom: true,
        panelVariant: "death-stake",
        buttonLabel: "Försök striden igen",
      },
      {
        label: "Läs en latinsk exorcism",
        responseTitle: "Död Genom Akademisk Övertro",
        response: "Orden studsar döda genom lyan. Gregor tvekar inte ens; rytmen verkar snarare söva de sista mänskliga delarna. Latin fungerar dåligt mot varelser som fanns före alfabetet.",
        logline: "Loggbok: Latin är utmärkt för akademiska missförstånd men värdelöst mot sådant som levde innan alfabetet fick ambitioner.",
        completesTask: false,
        retryRoom: true,
        panelVariant: "death-latin",
        buttonLabel: "Försök striden igen",
      },
      {
        label: "Kasta sprit och salt (Rätt metod)",
        responseTitle: missingClues.length ? "Död Genom Halv Teori" : "Edmund Graves",
        response: missingClues.length
          ? `Edmund försöker upprepa laboratoriets och katakombernas lärdomar, men han går in i striden med halva sanningen saknad. Utan ${missingClues.map((clueId) => CLUE_DEFINITIONS[clueId]?.title ?? clueId).join(", ")} blir slaget osammanhängande, och Gregor river ned honom innan metoden tar form.`
          : "Edmund blandar spriten med saltet och kastar den brinnande vätskan. Vetenskapen blir för tråkig för Gregor att motstå. Han imploderar i en puff av vardaglig kemi.",
        logline: missingClues.length
          ? `Loggbok: Jag försökte avsluta saken med en halv teori och fullt högmod. Saknade ledtrådar: ${missingClues.map((clueId) => CLUE_DEFINITIONS[clueId]?.title ?? clueId).join(", ")}.`
          : roomTask.completionText,
        completesTask: !missingClues.length,
        retryRoom: Boolean(missingClues.length),
        panelVariant: missingClues.length ? "death-proof" : undefined,
        advanceToNextRoom: !missingClues.length,
        buttonLabel: missingClues.length ? "Sök fler ledtrådar" : "Till Countess",
      },
      {
        response: "Edmund åker hem. Gregor är en fläck. Countess tackar för underhållningen medan Edmund fortsätter kalla kosmiska fasor för statisk elektricitet.",
        responseTitle: "Död Genom Ren Självsäkerhet",
        response: "Edmund visar sitt fickur. Gregor äter upp det. 'Tid smakar mässing.'",
        logline: "Loggbok: Att argumentera med Gregor visade sig lika fruktbart som att undervisa en storm i etikett. Monstret åt dessutom mitt ur.",
        completesTask: false,
        retryRoom: true,
        panelVariant: "death-logic",
        buttonLabel: "Försök striden igen",
      },
    ];
  }

  return [
    {
      label: stripInteractPrompt(roomTask.prompt),
      responseTitle: room.title,
      response: roomTask.completionText ?? room.rationalization,
      logline: roomTask.completionText ?? room.rationalization,
    },
    {
      responseTitle: "Edmund Graves",
      response: room.rationalization,
      logline: room.rationalization,
    },
    {
      label: "Dolj obehaget och anteckna torrt",
      responseTitle: "Loggbok",
      response: `Edmund noterar stelt: ${room.entryText}`,
      logline: `Loggbok: ${room.entryText}`,
    },
  ];
}

function stripInteractPrompt(prompt) {
  return prompt.replace(/\[E\]\s*/g, "");
}

function applyNearestFilter(scene, textureKey) {
  if (scene.textures.exists(textureKey)) {
    scene.textures.get(textureKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
}

function createDirectionalAnimation(scene, animationKey, frameKeys, frameDuration) {
  if (scene.anims.exists(animationKey)) {
    return;
  }

  scene.anims.create({
    key: animationKey,
    frames: frameKeys.map((key) => ({ key })),
    frameRate: Math.max(1, Math.round(1000 / frameDuration)),
    repeat: -1,
  });
}

function ensureFallbackTexture(scene, id, palette) {
  const textureKey = `${id}-fallback`;
  if (scene.textures.exists(textureKey)) {
    return textureKey;
  }

  const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
  graphics.fillStyle(0xf4d8c8, 1);
  graphics.fillRect(5, 0, 6, 6);
  graphics.fillStyle(parseColor(palette.coat ?? palette.corsetShadow ?? palette.gloves ?? "#444444"), 1);
  graphics.fillRect(3, 6, 10, 8);
  graphics.fillStyle(parseColor(palette.tie ?? palette.corsetHighlight ?? "#8B0000"), 1);
  graphics.fillRect(7, 6, 2, 5);
  graphics.fillStyle(parseColor(palette.trousers ?? "#1A237E"), 1);
  graphics.fillRect(4, 14, 3, 6);
  graphics.fillRect(9, 14, 3, 6);
  if (palette.eyes) {
    graphics.fillStyle(parseColor(palette.eyes), 1);
    graphics.fillRect(6, 2, 1, 1);
    graphics.fillRect(9, 2, 1, 1);
  }
  graphics.generateTexture(textureKey, 16, 20);
  graphics.destroy();
  scene.textures.get(textureKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
  return textureKey;
}

function parseColor(hex) {
  return Number.parseInt(hex.replace("#", ""), 16);
}

function normalizeAxis(horizontal, vertical) {
  if (horizontal === 0 && vertical === 0) {
    return { x: 0, y: 0 };
  }

  const magnitude = Math.hypot(horizontal, vertical);
  return {
    x: horizontal / magnitude,
    y: vertical / magnitude,
  };
}

function resolveFacing(horizontal, vertical, fallbackFacing) {
  if (horizontal === 0 && vertical === 0) {
    return fallbackFacing;
  }

  const normalized = normalizeAxis(horizontal, vertical);
  let bestDirection = fallbackFacing;
  let bestScore = -Infinity;
  for (const direction of ROTATION_DIRECTIONS) {
    const vector = directionToVector(direction);
    const score = normalized.x * vector.x + normalized.y * vector.y;
    if (score > bestScore) {
      bestScore = score;
      bestDirection = direction;
    }
  }
  return bestDirection;
}

function directionToVector(direction) {
  switch (direction) {
    case "south":
      return { x: 0, y: 1 };
    case "south-east":
      return { x: 1, y: 1 };
    case "east":
      return { x: 1, y: 0 };
    case "north-east":
      return { x: 1, y: -1 };
    case "north":
      return { x: 0, y: -1 };
    case "north-west":
      return { x: -1, y: -1 };
    case "west":
      return { x: -1, y: 0 };
    case "south-west":
      return { x: -1, y: 1 };
    default:
      return { x: 0, y: 1 };
  }
}

function isNearPoint(position, point, radius) {
  if (!point) {
    return false;
  }

  return Phaser.Math.Distance.Between(position.x, position.y, point.x, point.y) <= radius;
}