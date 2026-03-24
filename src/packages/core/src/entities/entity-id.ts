export type EntityId = number & { readonly __brand: "EntityId" };

export function nextEntityId(counter: { value: number }): EntityId {
  const id = counter.value;
  counter.value += 1;
  return id as EntityId;
}
