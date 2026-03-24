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

/** Keep viewport rectangle inside world bounds (Phase 4). */
export function updateCameraFollowPlayer(cam: CameraState, playerPos: Vec2, g: GameDefaults): void {
  const hw = g.viewport.widthWorldUnits / 2;
  const hh = g.viewport.heightWorldUnits / 2;
  cam.centerX = Math.min(Math.max(playerPos.x, hw), g.world.width - hw);
  cam.centerY = Math.min(Math.max(playerPos.y, hh), g.world.height - hh);
}
