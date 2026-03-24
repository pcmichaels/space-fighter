/**
 * Semi-fixed timestep: accumulate real frame time and run zero or more fixed substeps per frame.
 */

export class FixedStepper {
  private accumulator = 0;

  constructor(
    private readonly fixedDeltaSeconds: number,
    private readonly maxSubstepsPerFrame: number,
  ) {}

  /**
   * Feed wall-clock frame delta; returns how many fixed steps to run (capped).
   * Leftover time stays in the accumulator (deterministic across identical inputs).
   */
  consumeFrameDelta(frameDeltaSeconds: number): number {
    this.accumulator += frameDeltaSeconds;
    let steps = 0;
    while (this.accumulator >= this.fixedDeltaSeconds && steps < this.maxSubstepsPerFrame) {
      this.accumulator -= this.fixedDeltaSeconds;
      steps += 1;
    }
    return steps;
  }

  get pendingSeconds(): number {
    return this.accumulator;
  }
}
