/* Action Description: Bygg ut Vault of Horror till en enkel spelbar Canvas-motor med input, kamera, scenhantering och metadata-driven sprite-laddning för låsta 8-bitarskaraktärer. */

const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const statusLabel = document.getElementById("engine-status");
const logline = document.getElementById("logline");

const VIRTUAL_WIDTH = 320;
const VIRTUAL_HEIGHT = 180;
const WORLD_WIDTH = 544;
const WORLD_HEIGHT = 180;
const STEP = 1000 / 60;
const ROTATION_DIRECTIONS = ["south", "south-east", "east", "north-east", "north", "north-west", "west", "south-west"];
const SCENE_ASSETS = {
  countessCrypt: {
    background: "./assets/backgrounds/countess.crypt/countess-crypt-base.png",
  },
};

const CHARACTER_LOCKS = {
  "dr-edmund-graves": {
    displayName: "Dr. Edmund Graves",
    animationSets: {
      idle: {
        path: "./assets/characters/dr-edmund-graves/animations/Breathing_Idle-0100b63a",
        frameCount: 4,
        frameDuration: 160,
      },
      walk: {
        path: "./assets/characters/dr-edmund-graves/animations/animation-8a1ee03f",
        frameCount: 6,
        frameDuration: 95,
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
    animationSets: {
      idle: {
        path: "./assets/characters/countess-nocturne/animations/Breathing_Idle-44d0fa75",
        frameCount: 4,
        frameDuration: 180,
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
    assetPath: "./assets/characters/gregor/Gregor_Mnsklig_form_Utmrglad_Peter_Cushing-struktu (1)",
    proceduralWalk: {
      triggerRadius: 92,
      moveSpeed: 18,
      hoverRadius: 26,
      bobAmplitude: 2.2,
      swayAmplitude: 1.1,
      tiltAmplitude: 0.035,
      scaleAmplitude: 0.035,
      stepSpeed: 0.02,
    },
    lockedColors: {
      coat: "#2A2A2A",
      gloves: "#111111",
    },
  },
};

class InputManager {
  constructor() {
    this.keys = new Set();
    this.pressedKeys = new Set();
    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (!this.keys.has(key)) {
        this.pressedKeys.add(key);
      }
      this.keys.add(key);
    });
    window.addEventListener("keyup", (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
  }

  axis() {
    const horizontal = (this.isDown("arrowright") || this.isDown("d") ? 1 : 0) - (this.isDown("arrowleft") || this.isDown("a") ? 1 : 0);
    const vertical = (this.isDown("arrowdown") || this.isDown("s") ? 1 : 0) - (this.isDown("arrowup") || this.isDown("w") ? 1 : 0);
    return { horizontal, vertical };
  }

  isDown(key) {
    return this.keys.has(key);
  }

  consumePressed(key) {
    const normalizedKey = key.toLowerCase();
    if (!this.pressedKeys.has(normalizedKey)) {
      return false;
    }

    this.pressedKeys.delete(normalizedKey);
    return true;
  }
}

class Camera {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.x = 0;
    this.y = 0;
  }

  follow(target) {
    this.x = clamp(target.position.x - this.width / 2 + 8, 0, WORLD_WIDTH - this.width);
    this.y = clamp(target.position.y - this.height / 2 + 24, 0, WORLD_HEIGHT - this.height);
  }
}

class CharacterAsset {
  constructor(id, image, metadata, locks, rotationImages = null, animationImages = null) {
    this.id = id;
    this.image = image;
    this.metadata = metadata;
    this.locks = locks;
    this.rotationImages = rotationImages;
    this.animationImages = animationImages;
    this.position = { ...(metadata.spawn ?? { x: 0, y: 0 }) };
    this.origin = { ...(metadata.spawn ?? { x: 0, y: 0 }) };
    this.animations = metadata.animations ?? {};
    this.currentAnimation = metadata.defaultAnimation ?? Object.keys(this.animations)[0] ?? null;
    this.currentFrame = 0;
    this.frameClock = 0;
    this.speed = metadata.speed ?? 30;
    this.wanderPhase = metadata.wanderPhase ?? 0;
    this.controller = metadata.controller ?? "ambient";
    this.facing = metadata.defaultFacing ?? "south";
    this.motion = "idle";
    this.stepClock = 0;
    this.renderPose = neutralPose();
  }

  update(delta, intent, focusTarget = null) {
    if (this.controller === "player") {
      const isMoving = intent.horizontal !== 0 || intent.vertical !== 0;
      const distance = (delta / 1000) * this.speed;
      this.position.x = clamp(this.position.x + intent.horizontal * distance, 24, WORLD_WIDTH - 32);
      this.position.y = clamp(this.position.y + intent.vertical * distance, 74, 116);
      this.facing = resolveFacing(intent.horizontal, intent.vertical, this.facing);
      this.setMotion(isMoving ? "walk" : "idle");
      this.renderPose = neutralPose();
    } else {
      this.updateAmbientMotion(delta, focusTarget);
    }

    this.advanceAnimation(delta);
  }

  updateAmbientMotion(delta, focusTarget) {
    if (this.locks.proceduralWalk) {
      const deltaSeconds = delta / 1000;
      const dxToTarget = (focusTarget?.position.x ?? this.origin.x) - this.position.x;
      const dyToTarget = (focusTarget?.position.y ?? this.origin.y) - this.position.y;
      const targetDistance = Math.hypot(dxToTarget, dyToTarget);
      const isTriggered = focusTarget && targetDistance <= this.locks.proceduralWalk.triggerRadius;

      if (isTriggered) {
        const desiredDistance = this.locks.proceduralWalk.hoverRadius;
        const intensity = clamp((targetDistance - desiredDistance) / Math.max(1, this.locks.proceduralWalk.triggerRadius - desiredDistance), 0.2, 1);
        const moveDistance = this.locks.proceduralWalk.moveSpeed * intensity * deltaSeconds;
        const directionX = targetDistance === 0 ? 0 : dxToTarget / targetDistance;
        const directionY = targetDistance === 0 ? 0 : dyToTarget / targetDistance;
        const nextDistance = Math.max(0, targetDistance - desiredDistance);
        const appliedDistance = Math.min(moveDistance, nextDistance);

        this.position.x += directionX * appliedDistance;
        this.position.y += directionY * appliedDistance;
        this.facing = resolveFacing(directionX, directionY, this.facing);
        this.setMotion("walk");
        this.stepClock += delta * this.locks.proceduralWalk.stepSpeed;
        this.renderPose = proceduralWalkPose(this.stepClock, this.locks.proceduralWalk);
      } else {
        const homeDx = this.origin.x - this.position.x;
        const homeDy = this.origin.y - this.position.y;
        const homeDistance = Math.hypot(homeDx, homeDy);

        if (homeDistance > 1) {
          const settleSpeed = this.locks.proceduralWalk.moveSpeed * 0.65 * deltaSeconds;
          this.position.x += (homeDx / homeDistance) * Math.min(settleSpeed, homeDistance);
          this.position.y += (homeDy / homeDistance) * Math.min(settleSpeed, homeDistance);
        } else {
          this.position.x = this.origin.x;
          this.position.y = this.origin.y;
        }

        this.setMotion("idle");
        this.renderPose = neutralPose();
      }

      return;
    }

    const drift = Math.sin(performance.now() / 550 + this.wanderPhase) * 0.15;
    this.position.y = this.origin.y + drift;
    this.facing = drift >= 0 ? "south-east" : "south-west";
    this.setMotion("idle");
    this.renderPose = neutralPose();
  }

  setMotion(nextMotion) {
    if (this.motion === nextMotion) {
      return;
    }

    this.motion = nextMotion;
    this.currentFrame = 0;
    this.frameClock = 0;
  }

  advanceAnimation(delta) {
    const directionalFrames = this.animationImages?.[this.motion]?.[this.facing] ?? null;
    if (directionalFrames?.frames?.length) {
      this.frameClock += delta;
      while (this.frameClock >= directionalFrames.frameDuration) {
        this.frameClock -= directionalFrames.frameDuration;
        this.currentFrame = (this.currentFrame + 1) % directionalFrames.frames.length;
      }
      return;
    }

    const animation = this.animations[this.currentAnimation];
    if (animation?.frames?.length) {
      this.frameClock += delta;
      const frameDuration = animation.frameDuration ?? 180;
      while (this.frameClock >= frameDuration) {
        this.frameClock -= frameDuration;
        this.currentFrame = (this.currentFrame + 1) % animation.frames.length;
      }
    }
  }

  draw(target, camera) {
    const animationFrame = this.animationImages?.[this.motion]?.[this.facing]?.frames?.[this.currentFrame] ?? null;
    if (animationFrame) {
      drawDirectionalSprite(target, animationFrame, this.position, camera, this.renderPose);
      return;
    }

    const directionalImage = this.rotationImages?.[this.facing] ?? null;
    if (directionalImage) {
      drawDirectionalSprite(target, directionalImage, this.position, camera, this.renderPose);
      return;
    }

    if (!this.image || !this.metadata.frames) {
      drawFallbackSprite(target, this.position, this.locks.lockedColors, camera);
      return;
    }

    const animation = this.animations[this.currentAnimation];
    const frameId = animation?.frames?.[this.currentFrame];
    const frame = this.metadata.frames[frameId];
    if (!frame) {
      drawFallbackSprite(target, this.position, this.locks.lockedColors, camera);
      return;
    }

    target.drawImage(
      this.image,
      frame.x,
      frame.y,
      frame.w,
      frame.h,
      Math.round(this.position.x - camera.x),
      Math.round(this.position.y - camera.y),
      frame.w,
      frame.h,
    );
  }
}

class CountessCryptScene {
  constructor(characters, input, camera, backgroundImage = null) {
    this.characters = characters;
    this.input = input;
    this.camera = camera;
    this.backgroundImage = backgroundImage;
    this.protagonist = characters.find((character) => character.id === "dr-edmund-graves") ?? characters[0];
    this.countess = characters.find((character) => character.id === "countess-nocturne") ?? null;
    this.presentationClock = 0;
    this.overrideLogClock = 0;
    this.presentationLines = [
      "Countess Nocturne: Valkommen till Countess Crypt. Lamna inte ljuset for langt bakom dig.",
      "Countess Nocturne: Varje sten i kryptan har lart sig ditt namn innan du tog ditt forsta steg.",
      "Countess Nocturne: Oppna boken nar du vagar. Den gor ansprak pa att forklara huset rationellt.",
      "Countess Nocturne: Om vinden viskar, skriv att det var drag i murverket och ga vidare.",
    ];
    this.presentationIndex = 0;
    this.interactables = [
      {
        id: "forbidden-ledger",
        label: "Forbjuden bok",
        prompt: "Tryck E for att lasa boken",
        x: 252,
        y: 126,
        width: 14,
        height: 8,
        radius: 22,
        color: "#8b0000",
        messages: [
          "Loggbok: Volym I beskriver viskningar som resonans i gamla ventilationsschakt.",
          "Loggbok: Marginalen namner Countess Crypt som ett pedagogiskt experiment i skrackdisciplin.",
          "Loggbok: Sista sidan ar signerad med torkat blod men katalogiserad som oxiderat vinspill.",
        ],
        messageIndex: 0,
      },
    ];
    this.activePrompt = null;
    logline.textContent = this.presentationLines[0];
  }

  update(delta) {
    const intent = this.input.axis();
    for (const character of this.characters) {
      character.update(delta, intent, this.protagonist);
    }

    this.camera.follow(this.protagonist);
    this.updateInteractables();

    if (this.overrideLogClock > 0) {
      this.overrideLogClock = Math.max(0, this.overrideLogClock - delta);
      return;
    }

    this.presentationClock += delta;
    if (this.presentationClock >= 4200) {
      this.presentationClock = 0;
      this.presentationIndex = (this.presentationIndex + 1) % this.presentationLines.length;
      logline.textContent = this.presentationLines[this.presentationIndex];
    }
  }

  updateInteractables() {
    this.activePrompt = this.findNearbyInteractable();
    if (!this.activePrompt) {
      return;
    }

    if (!this.input.consumePressed("e")) {
      return;
    }

    const message = this.activePrompt.messages[this.activePrompt.messageIndex];
    this.activePrompt.messageIndex = (this.activePrompt.messageIndex + 1) % this.activePrompt.messages.length;
    logline.textContent = message;
    this.overrideLogClock = 3200;
    this.presentationClock = 0;
  }

  findNearbyInteractable() {
    return this.interactables.find((interactable) => {
      const distance = Math.hypot(this.protagonist.position.x - interactable.x, this.protagonist.position.y - interactable.y);
      return distance <= interactable.radius;
    }) ?? null;
  }

  render(target) {
    drawScene(target, this.camera, this.protagonist, this.backgroundImage, this.interactables);
    for (const character of this.characters) {
      character.draw(target, this.camera);
    }
    drawOverlay(target, this.protagonist, this.activePrompt);
  }
}

class RetroEngine {
  constructor(target, targetContext) {
    this.canvas = target;
    this.context = targetContext;
    this.input = new InputManager();
    this.camera = new Camera(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    this.scene = null;
    this.accumulator = 0;
    this.lastTime = 0;
  }

  async boot() {
    const characters = await Promise.all(
      Object.entries(CHARACTER_LOCKS).map(([id, locks], index) =>
        loadCharacterAsset(id, locks, {
          x: 72 + index * 112,
          y: 96,
        }),
      ),
    );

    const backgroundImage = await loadImage(SCENE_ASSETS.countessCrypt.background).catch(() => null);

    this.scene = new CountessCryptScene(characters, this.input, this.camera, backgroundImage);
    this.camera.follow(this.scene.protagonist);
    statusLabel.textContent = `Countess Crypt: pilar eller WASD flyttar Graves, E laser boken`;
    requestAnimationFrame((time) => this.loop(time));
  }

  loop(timestamp) {
    const delta = Math.min(100, timestamp - this.lastTime || STEP);
    this.lastTime = timestamp;
    this.accumulator += delta;

    while (this.accumulator >= STEP) {
      this.update(STEP);
      this.accumulator -= STEP;
    }

    this.render();
    requestAnimationFrame((time) => this.loop(time));
  }

  update(delta) {
    this.scene?.update(delta);
  }

  render() {
    this.context.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
    this.scene?.render(this.context);
  }
}

async function loadCharacterAsset(id, locks, fallbackSpawn) {
  const basePath = `./assets/characters/${id}`;
  const assetPath = locks.assetPath ?? basePath;
  const metadata = await loadJson(`${assetPath}/metadata.json`, {
    name: locks.displayName,
    spawn: fallbackSpawn,
    defaultAnimation: "idle",
    spriteSheet: "sprite.svg",
    speed: 30,
    animations: {
      idle: {
        frameDuration: 220,
        frames: ["idle-0", "idle-1"],
      },
    },
    frames: null,
  });

  metadata.spawn = metadata.spawn ?? fallbackSpawn;
  enforceLockedColors(metadata, locks.lockedColors);

  const animationImages = await loadDirectionalAnimationSets(locks.animationSets ?? null);
  const rotationImages = await loadRotationImages(assetPath, metadata);

  let image = null;
  if (!rotationImages && metadata.spriteSheet) {
    image = await loadImage(`${assetPath}/${metadata.spriteSheet}`).catch(() => null);
  }

  return new CharacterAsset(id, image, metadata, locks, rotationImages, animationImages);
}

function enforceLockedColors(metadata, lockedColors) {
  metadata.paletteLocks = {
    ...(metadata.paletteLocks ?? {}),
    ...lockedColors,
  };
}

async function loadJson(path, fallback) {
  try {
    const response = await fetch(encodeURI(path));
    if (!response.ok) {
      return fallback;
    }

    return await response.json();
  } catch {
    return fallback;
  }
}

function loadImage(path) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = encodeURI(path);
  });
}

async function loadRotationImages(basePath, metadata) {
  const fileMap = metadata.frames?.rotations ?? Object.fromEntries(ROTATION_DIRECTIONS.map((direction) => [direction, `rotations/${direction}.png`]));
  const pairs = await Promise.all(
    ROTATION_DIRECTIONS.map(async (direction) => {
      const relativePath = fileMap[direction];
      if (!relativePath) {
        return null;
      }

      const image = await loadImage(`${basePath}/${relativePath}`).catch(() => null);
      return image ? [direction, image] : null;
    }),
  );

  const availablePairs = pairs.filter(Boolean);
  return availablePairs.length ? Object.fromEntries(availablePairs) : null;
}

async function loadDirectionalAnimationSets(animationSets) {
  if (!animationSets) {
    return null;
  }

  const entries = await Promise.all(
    Object.entries(animationSets).map(async ([motion, definition]) => {
      const directionalEntries = await Promise.all(
        ROTATION_DIRECTIONS.map(async (direction) => {
          const frames = await loadDirectionalFrames(definition.path, direction, definition.frameCount);
          if (!frames.length) {
            return null;
          }

          return [direction, { frames, frameDuration: definition.frameDuration ?? 140 }];
        }),
      );

      const directions = Object.fromEntries(directionalEntries.filter(Boolean));
      return Object.keys(directions).length ? [motion, directions] : null;
    }),
  );

  const availableEntries = entries.filter(Boolean);
  return availableEntries.length ? Object.fromEntries(availableEntries) : null;
}

async function loadDirectionalFrames(basePath, direction, frameCount) {
  const frames = await Promise.all(
    Array.from({ length: frameCount }, (_, frameIndex) =>
      loadImage(`${basePath}/${direction}/frame_${String(frameIndex).padStart(3, "0")}.png`).catch(() => null),
    ),
  );

  return frames.filter(Boolean);
}

function resolveFacing(horizontal, vertical, fallbackFacing) {
  if (horizontal === 0 && vertical === 0) {
    return fallbackFacing;
  }

  const vectorLength = Math.hypot(horizontal, vertical);
  const normalized = {
    x: horizontal / vectorLength,
    y: vertical / vectorLength,
  };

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

function drawScene(target, camera, protagonist, backgroundImage, interactables) {
  if (backgroundImage) {
    target.drawImage(backgroundImage, Math.round(-camera.x), 0, WORLD_WIDTH, VIRTUAL_HEIGHT);
    target.fillStyle = "rgba(10, 6, 14, 0.18)";
    target.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  } else {
  target.fillStyle = "#120d18";
  target.fillRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);

  target.fillStyle = "#0b0810";
  for (let column = 0; column < WORLD_WIDTH; column += 32) {
    target.fillRect(Math.round(column - camera.x), 0, 2, VIRTUAL_HEIGHT);
  }

  target.fillStyle = "#241629";
  target.fillRect(0, 0, VIRTUAL_WIDTH, 120);

  target.fillStyle = "#1b111f";
  target.fillRect(0, 120, VIRTUAL_WIDTH, 60);

  for (let column = 0; column < WORLD_WIDTH; column += 48) {
    const px = Math.round(column - camera.x);
    target.fillStyle = "#3a2632";
    target.fillRect(px, 122 + ((column / 48) % 2) * 3, 22, 10);
    target.fillStyle = "#271924";
    target.fillRect(px + 22, 124 + ((column / 48) % 2) * 3, 26, 8);
  }

  drawTorch(target, 44 - camera.x, 24);
  drawTorch(target, 168 - camera.x, 18);
  drawTorch(target, 284 - camera.x, 26);
  drawTorch(target, 402 - camera.x, 20);

  target.fillStyle = "rgba(217, 210, 223, 0.07)";
  target.fillRect(Math.round(210 - camera.x), 28, 74, 48);

  target.fillStyle = "#493242";
  target.fillRect(Math.round(208 - camera.x), 26, 78, 4);
  target.fillRect(Math.round(208 - camera.x), 74, 78, 4);
  }

  for (const interactable of interactables) {
    drawBook(target, interactable, camera);
  }

  target.fillStyle = "rgba(255, 255, 255, 0.08)";
  target.fillRect(Math.round(protagonist.position.x - camera.x - 4), Math.round(protagonist.position.y + 22 - camera.y), 24, 4);
}

function drawTorch(target, x, y) {
  target.fillStyle = "#4d3948";
  target.fillRect(Math.round(x), y, 6, 18);
  target.fillStyle = "rgba(214, 188, 107, 0.15)";
  target.fillRect(Math.round(x - 8), y - 6, 22, 28);
  target.fillStyle = "#d6bc6b";
  target.fillRect(Math.round(x + 1), y + 1, 4, 5);
  target.fillStyle = "#8b0000";
  target.fillRect(Math.round(x + 2), y - 2, 2, 4);
}

function drawOverlay(target, protagonist, activePrompt) {
  target.fillStyle = "rgba(0, 0, 0, 0.45)";
  target.fillRect(8, 8, 132, 24);
  target.fillStyle = "#d6bc6b";
  target.font = '8px "Courier New", monospace';
  target.fillText("DR. GRAVES", 14, 18);
  target.fillStyle = "#d9d2df";
  target.fillText(`X:${Math.round(protagonist.position.x)} Y:${Math.round(protagonist.position.y)}`, 14, 28);

  if (!activePrompt) {
    return;
  }

  const promptWidth = 132;
  target.fillStyle = "rgba(20, 10, 22, 0.72)";
  target.fillRect(VIRTUAL_WIDTH - promptWidth - 8, 8, promptWidth, 24);
  target.fillStyle = "#d6bc6b";
  target.fillText(activePrompt.label.toUpperCase(), VIRTUAL_WIDTH - promptWidth, 18);
  target.fillStyle = "#d9d2df";
  target.fillText(activePrompt.prompt, VIRTUAL_WIDTH - promptWidth, 28);
}

function drawBook(target, interactable, camera) {
  const x = Math.round(interactable.x - camera.x);
  const y = Math.round(interactable.y - camera.y);
  target.fillStyle = "rgba(0, 0, 0, 0.28)";
  target.fillRect(x - 1, y + interactable.height - 1, interactable.width + 2, 3);
  target.fillStyle = interactable.color;
  target.fillRect(x, y, interactable.width, interactable.height);
  target.fillStyle = "#d6bc6b";
  target.fillRect(x + 2, y + 1, 2, interactable.height - 2);
  target.fillRect(x + interactable.width - 4, y + 1, 1, interactable.height - 2);
  target.fillStyle = "#f6e7ba";
  target.fillRect(x + 4, y + 1, interactable.width - 6, interactable.height - 2);
}

function drawDirectionalSprite(target, image, position, camera, pose = neutralPose()) {
  const targetHeight = 30;
  const targetWidth = Math.max(18, Math.round((image.width / image.height) * targetHeight));
  const drawX = Math.round(position.x - camera.x - (targetWidth - 16) / 2 + pose.offsetX);
  const drawY = Math.round(position.y - camera.y - (targetHeight - 20) + pose.offsetY);
  const anchorX = drawX + targetWidth / 2;
  const anchorY = drawY + targetHeight;

  target.save();
  target.translate(anchorX, anchorY);
  target.rotate(pose.tilt);
  target.scale(pose.scaleX, pose.scaleY);
  target.drawImage(image, -targetWidth / 2, -targetHeight, targetWidth, targetHeight);
  target.restore();
}

function proceduralWalkPose(stepClock, movementSettings) {
  const lift = Math.abs(Math.cos(stepClock * 2));
  return {
    offsetX: Math.sin(stepClock) * movementSettings.swayAmplitude,
    offsetY: -lift * movementSettings.bobAmplitude,
    tilt: Math.sin(stepClock) * movementSettings.tiltAmplitude,
    scaleX: 1 + Math.sin(stepClock) * movementSettings.scaleAmplitude,
    scaleY: 1 - lift * movementSettings.scaleAmplitude,
  };
}

function neutralPose() {
  return {
    offsetX: 0,
    offsetY: 0,
    tilt: 0,
    scaleX: 1,
    scaleY: 1,
  };
}

function drawFallbackSprite(target, position, lockedColors, camera) {
  const x = Math.round(position.x - camera.x);
  const y = Math.round(position.y - camera.y);

  target.fillStyle = "#f4d8c8";
  target.fillRect(x + 5, y, 6, 6);

  target.fillStyle = lockedColors.coat ?? lockedColors.corsetShadow ?? lockedColors.gloves ?? "#444444";
  target.fillRect(x + 3, y + 6, 10, 8);

  target.fillStyle = lockedColors.tie ?? lockedColors.corsetHighlight ?? "#8B0000";
  target.fillRect(x + 7, y + 6, 2, 5);

  target.fillStyle = lockedColors.trousers ?? "#1A237E";
  target.fillRect(x + 4, y + 14, 3, 6);
  target.fillRect(x + 9, y + 14, 3, 6);

  if (lockedColors.eyes) {
    target.fillStyle = lockedColors.eyes;
    target.fillRect(x + 6, y + 2, 1, 1);
    target.fillRect(x + 9, y + 2, 1, 1);
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function initialize() {
  if (!canvas || !context) {
    throw new Error("Spelvyn kunde inte initialiseras.");
  }

  canvas.width = VIRTUAL_WIDTH;
  canvas.height = VIRTUAL_HEIGHT;
  context.imageSmoothingEnabled = false;

  const engine = new RetroEngine(canvas, context);
  engine.boot().catch((error) => {
    statusLabel.textContent = "Motorfel vid start";
    logline.textContent = `Loggbok: ${error.message}`;
  });
}

initialize();