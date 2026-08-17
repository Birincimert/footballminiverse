/**
 * Game Engine Foundation - Hint Application Service
 * Orchestrates game-specific hint providers.
 */

import type { IHintProvider } from "../domain/contracts";
import type { GameType, Hint } from "../domain/types";

export class HintService {
  private readonly providers: Map<GameType, IHintProvider<any, any>> = new Map();

  registerProvider(provider: IHintProvider<any, any>): void {
    this.providers.set(provider.gameType, provider);
  }

  async getHint<TContext, TData>(
    gameType: GameType,
    context: TContext,
    level: number
  ): Promise<Hint<TData> | null> {
    const provider = this.providers.get(gameType);
    if (!provider) {
      throw new Error(`No hint provider registered for game type: ${gameType}`);
    }
    return provider.generateHint(context, level);
  }
}

export const hintService = new HintService();
