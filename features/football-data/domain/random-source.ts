/**
 * Random Source Abstraction
 * Allows domain/application services to generate randomness deterministically in tests or randomly in production.
 * Following docs/handbook/04_ARCHITECTURE.md #21 and 08_GAME_ENGINE.md
 */

export interface RandomSource {
  /**
   * Returns a pseudo-random floating point number between 0 (inclusive) and 1 (exclusive).
   */
  next(): number;

  /**
   * Returns a random integer between min (inclusive) and max (inclusive).
   */
  nextInt(min: number, max: number): number;

  /**
   * Returns a randomly chosen element from the array, or undefined if empty.
   */
  pickOne<T>(items: T[]): T | undefined;

  /**
   * Shuffles an array immutably and returns a new shuffled array.
   */
  shuffle<T>(items: T[]): T[];
}

export class DefaultRandomSource implements RandomSource {
  next(): number {
    return Math.random();
  }

  nextInt(min: number, max: number): number {
    const minCeil = Math.ceil(min);
    const maxFloor = Math.floor(max);
    return Math.floor(this.next() * (maxFloor - minCeil + 1)) + minCeil;
  }

  pickOne<T>(items: T[]): T | undefined {
    if (items.length === 0) return undefined;
    const index = this.nextInt(0, items.length - 1);
    return items[index];
  }

  shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}

export class SeededRandomSource implements RandomSource {
  private seed: number;

  constructor(seed: number = 42) {
    this.seed = seed;
  }

  next(): number {
    // Linear Congruential Generator (LCG)
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  nextInt(min: number, max: number): number {
    const minCeil = Math.ceil(min);
    const maxFloor = Math.floor(max);
    return Math.floor(this.next() * (maxFloor - minCeil + 1)) + minCeil;
  }

  pickOne<T>(items: T[]): T | undefined {
    if (items.length === 0) return undefined;
    const index = this.nextInt(0, items.length - 1);
    return items[index];
  }

  shuffle<T>(items: T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}

export const defaultRandomSource = new DefaultRandomSource();
