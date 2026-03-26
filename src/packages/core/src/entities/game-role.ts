import type { EntityId } from "./entity-id.js";

export type AlienKind = "transport" | "fighter" | "bomber";

export type GameRole =
  | { kind: "player"; hp: number; fireCooldown: number; fuel: number }
  | { kind: "bullet"; damage: number; timeLeft: number }
  | {
      kind: "alienMissile";
      damage: number;
      /** Damage applied when the missile crosses the Earth line (may differ from `damage`). */
      earthDamage: number;
      timeLeft: number;
      ownerId: EntityId;
    }
  | { kind: "bomb"; damage: number; timeLeft: number; ownerId: EntityId }
  | { kind: "fuelStation" }
  | { kind: "transport"; hp: number }
  | { kind: "fighter"; hp: number; homeTransportId: EntityId; missileCooldown: number }
  | { kind: "bomber"; hp: number; bombCooldown: number; missileCooldown: number }
  | { kind: "earthBuilding"; hp: number };
