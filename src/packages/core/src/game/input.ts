/**
 * Platform-agnostic input (Phase 3). Map keyboard/touch in app shells to this struct.
 */
export interface InputIntent {
  thrust: boolean;
  rotateLeft: boolean;
  rotateRight: boolean;
  fire: boolean;
}

export const emptyInputIntent: InputIntent = {
  thrust: false,
  rotateLeft: false,
  rotateRight: false,
  fire: false,
};
