/**
 * Game Engine Foundation - Game Generation Application Service
 * Registry and orchestrator for all registered minigame generators.
 */

import type { IGameGenerator } from "../domain/contracts";
import type { GameDifficulty, GameQuestion, GameSeed, GameType, SeededGenerationContext } from "../domain/types";

export class GameGenerationService {
  private readonly generators: Map<GameType, IGameGenerator<unknown, unknown>> = new Map();

  registerGenerator(generator: IGameGenerator<unknown, unknown>): void {
    this.generators.set(generator.gameType, generator);
  }

  async generateQuestion<TContent = unknown, TConfig = unknown>(
    gameType: GameType,
    params: {
      seed: GameSeed;
      difficulty: GameDifficulty;
      mode?: SeededGenerationContext["mode"];
      dateKey?: string;
      config?: TConfig;
    }
  ): Promise<GameQuestion<TContent>> {
    const generator = this.generators.get(gameType);
    if (!generator) {
      throw new Error(`No generator registered for game type: ${gameType}`);
    }

    const context: SeededGenerationContext = {
      seed: params.seed,
      difficulty: params.difficulty,
      mode: params.mode,
      dateKey: params.dateKey,
    };

    return generator.generate(context, params.config) as unknown as Promise<GameQuestion<TContent>>;
  }
}

export const gameGenerationService = new GameGenerationService();
