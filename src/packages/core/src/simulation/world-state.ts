import { nextEntityId } from "../entities/entity-id.js";
import type { Entity, EntityId } from "../entities/types.js";

/** Mutable entity store with deterministic key ordering for iteration. */
export class SimulationWorld {
  private readonly idCounter = { value: 1 };
  private readonly entities = new Map<EntityId, Entity>();

  spawn(entity: Omit<Entity, "id">): EntityId {
    const id = nextEntityId(this.idCounter);
    const full: Entity = { ...entity, id };
    this.entities.set(id, full);
    return id;
  }

  remove(id: EntityId): void {
    this.entities.delete(id);
  }

  get(id: EntityId): Entity | undefined {
    return this.entities.get(id);
  }

  /** Sorted ascending — stable, deterministic order for physics and pair checks. */
  sortedEntityIds(): EntityId[] {
    return [...this.entities.keys()].sort((a, b) => a - b);
  }

  readonlySnapshot(): ReadonlyMap<EntityId, Entity> {
    return this.entities;
  }

  /** Remove all entities and reset id generation (e.g. new game). */
  clear(): void {
    this.entities.clear();
    this.idCounter.value = 1;
  }
}
