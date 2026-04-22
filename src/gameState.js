/* Action Description: Skapa en GameState-modul som sparar rumsobservationer, flaggan door_unlocked och narrativ progression genom Vault of Horrors sju nivaer. */

import { ROOM_SEQUENCE, getLevelForRoom, getNextRoomId, getRoomDefinition } from "./worldData.js";

export class GameState {
  constructor() {
    this.reasonPoints = 100;
    this.collectedClues = new Set();
    this.roomState = new Map(
      ROOM_SEQUENCE.map((roomId) => [
        roomId,
        {
          observed: false,
          taskCompleted: false,
          obstacleCleared: false,
          dialogueStep: 0,
          seenChoices: [],
          door_unlocked: false,
          visited: false,
        },
      ]),
    );
    this.currentRoomId = ROOM_SEQUENCE[0];
    this.storyComplete = false;
    this.enterRoom(this.currentRoomId);
  }

  enterRoom(roomId) {
    const room = getRoomDefinition(roomId);
    if (!room) {
      throw new Error(`Okant rum: ${roomId}`);
    }

    this.currentRoomId = roomId;
    this.getRoomFlags(roomId).visited = true;
    return room;
  }

  getCurrentRoom() {
    return getRoomDefinition(this.currentRoomId);
  }

  getRoomFlags(roomId = this.currentRoomId) {
    const flags = this.roomState.get(roomId);
    if (!flags) {
      throw new Error(`Ingen state for rum: ${roomId}`);
    }

    return flags;
  }

  observeRoom(roomId = this.currentRoomId) {
    const flags = this.getRoomFlags(roomId);
    flags.observed = true;
    flags.taskCompleted = true;
    flags.door_unlocked = true;
    return flags;
  }

  completeRoomTask(roomId = this.currentRoomId) {
    return this.observeRoom(roomId);
  }

  clearRoomObstacle(roomId = this.currentRoomId) {
    const flags = this.getRoomFlags(roomId);
    flags.obstacleCleared = true;
    return flags;
  }

  isObstacleCleared(roomId = this.currentRoomId) {
    return this.getRoomFlags(roomId).obstacleCleared;
  }

  getDialogueStep(roomId = this.currentRoomId) {
    return this.getRoomFlags(roomId).dialogueStep ?? 0;
  }

  advanceDialogue(roomId = this.currentRoomId) {
    const flags = this.getRoomFlags(roomId);
    flags.dialogueStep += 1;
    return flags.dialogueStep;
  }

  resetDialogue(roomId = this.currentRoomId) {
    const flags = this.getRoomFlags(roomId);
    flags.dialogueStep = 0;
    return flags.dialogueStep;
  }

  hasSeenChoice(choiceId, roomId = this.currentRoomId) {
    return this.getRoomFlags(roomId).seenChoices.includes(choiceId);
  }

  markChoiceSeen(choiceId, roomId = this.currentRoomId) {
    const flags = this.getRoomFlags(roomId);
    if (!flags.seenChoices.includes(choiceId)) {
      flags.seenChoices.push(choiceId);
      return true;
    }

    return false;
  }

  getSeenChoices(roomId = this.currentRoomId) {
    return [...this.getRoomFlags(roomId).seenChoices];
  }

  collectClue(clueId) {
    if (!clueId || this.collectedClues.has(clueId)) {
      return false;
    }

    this.collectedClues.add(clueId);
    return true;
  }

  hasClue(clueId) {
    return this.collectedClues.has(clueId);
  }

  getCollectedClues() {
    return [...this.collectedClues];
  }

  getReasonPoints() {
    return this.reasonPoints;
  }

  decreaseReason(points = 20) {
    this.reasonPoints = Math.max(0, this.reasonPoints - points);
    return this.reasonPoints;
  }

  isMadness() {
    return this.reasonPoints <= 0;
  }

  isRoomTaskComplete(roomId = this.currentRoomId) {
    return this.getRoomFlags(roomId).taskCompleted;
  }

  canAdvance(roomId = this.currentRoomId) {
    const flags = this.getRoomFlags(roomId);
    return flags.door_unlocked && Boolean(getNextRoomId(roomId));
  }

  advanceToNextRoom() {
    const nextRoomId = getNextRoomId(this.currentRoomId);
    if (!nextRoomId) {
      this.storyComplete = true;
      return null;
    }

    this.enterRoom(nextRoomId);
    return getRoomDefinition(nextRoomId);
  }

  getCurrentLevel() {
    return getLevelForRoom(this.currentRoomId);
  }

  getProgress() {
    const observedRooms = ROOM_SEQUENCE.filter((roomId) => this.getRoomFlags(roomId).taskCompleted).length;
    return {
      observedRooms,
      totalRooms: ROOM_SEQUENCE.length,
      reasonPoints: this.reasonPoints,
      currentRoomId: this.currentRoomId,
      currentLevel: this.getCurrentLevel(),
      storyComplete: this.storyComplete,
      collectedClues: this.getCollectedClues(),
    };
  }
}