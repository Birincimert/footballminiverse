/**
 * Game Engine Foundation - Game Validation Application Service
 * Authoritative validator registry and orchestrator.
 */

import type { IAnswerValidator } from "../domain/contracts";
import type { GameAnswer, GameType, ValidationFeedback } from "../domain/types";

export class GameValidationService {
  private readonly validators: Map<GameType, IAnswerValidator<unknown, ValidationFeedback>> = new Map();

  registerValidator(validator: IAnswerValidator<unknown, ValidationFeedback>): void {
    this.validators.set(validator.gameType, validator);
  }

  async validateAnswer<TPayload = unknown, TResult extends ValidationFeedback = ValidationFeedback>(
    gameType: GameType,
    answer: GameAnswer<TPayload>
  ): Promise<TResult> {
    const validator = this.validators.get(gameType);
    if (!validator) {
      throw new Error(`No validator registered for game type: ${gameType}`);
    }

    return validator.validate(answer) as Promise<TResult>;
  }
}

export const gameValidationService = new GameValidationService();
