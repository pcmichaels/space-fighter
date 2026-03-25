import type { GameDefaults } from "../config.js";
import type { Vec2 } from "../math/vec2.js";

export interface CameraState {
  centerX: number;
  centerY: number;
}

export function createInitialCamera(g: GameDefaults): CameraState {
  return {
    centerX: g.world.width / 2,
    centerY: g.world.height / 2,
  };
}

/**
 * Lock the camera to the player so the ship stays at the viewport center; the world scrolls past
 * (viewport may extend outside world bounds near edges — see rendering).
 */
export function updateCameraFollowPlayer(cam: CameraState, playerPos: Vec2, _g: GameDefaults): void {
  cam.centerX = playerPos.x;
  cam.centerY = playerPos.y;
}
