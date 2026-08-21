/**
 * Guess the Player Answer Validator
 * Implements IAnswerValidator contract with rich proximity detection and validation feedback.
 * Strict adherence to docs/handbook/08_GAME_ENGINE.md
 */

import type {
  GameAnswer,
  GameType,
  IAnswerValidator,
  ValidationFeedback,
} from "../../core";
import type { IPlayerRepository } from "../../../football-data";
import { evaluateGuessProximity } from "../domain/rules";
import type {
  GuessProximityFeedback,
  GuessTargetPlayerDto,
} from "../domain/types";

export interface GuessAnswerPayload {
  guessedPlayerId: string;
  targetPlayer: GuessTargetPlayerDto;
  targetClubIds?: string[];
  targetCompetitionIds?: string[];
}

export interface GuessValidationResult extends ValidationFeedback {
  isCorrect: boolean;
  proximityFeedback?: GuessProximityFeedback;
  errorMessage?: string;
}

export class GuessThePlayerValidator
  implements IAnswerValidator<GuessAnswerPayload, GuessValidationResult>
{
  readonly gameType: GameType = "guess-the-player";

  constructor(
    private readonly playerRepository: IPlayerRepository,
    private readonly fallbackRepo?: IPlayerRepository
  ) {}

  /**
   * Validates player guess against authoritative target player.
   */
  async validate(
    answer: GameAnswer<GuessAnswerPayload>
  ): Promise<GuessValidationResult> {
    const { guessedPlayerId, targetPlayer, targetClubIds, targetCompetitionIds } =
      answer.payload;

    if (!guessedPlayerId || typeof guessedPlayerId !== "string") {
      return {
        isValid: false,
        isCorrect: false,
        message: "No player selected.",
        errorMessage: "PLAYER_NOT_SELECTED",
      };
    }

    // 1. Resolve guessed player from repository
    let guessed = await this.playerRepository.getById(guessedPlayerId);
    if (!guessed) {
      guessed = await this.playerRepository.getBySlug(guessedPlayerId);
    }
    if (!guessed && this.fallbackRepo) {
      guessed = await this.fallbackRepo.getById(guessedPlayerId);
    }

    if (!guessed) {
      return {
        isValid: false,
        isCorrect: false,
        message: "Selected footballer not found in database.",
        errorMessage: "PLAYER_NOT_FOUND",
      };
    }

    // 2. Fetch guessed player's club history for proximity check
    const guessedClubHistories = await this.playerRepository.getClubHistory(guessed.id);
    const guessedClubIds = (guessedClubHistories || []).map((ch) => ch.clubId);
    if (guessed.currentClubId && !guessedClubIds.includes(guessed.currentClubId)) {
      guessedClubIds.push(guessed.currentClubId);
    }

    // 3. Compute target club IDs if not explicitly passed
    const resolvedTargetClubs =
      targetClubIds && targetClubIds.length > 0
        ? targetClubIds
        : targetPlayer.careerTimeline.map((c) => c.clubId);

    // 4. Evaluate Proximity Feedback
    const proximity = evaluateGuessProximity(
      {
        id: guessed.id,
        displayName: guessed.displayName || guessed.fullName,
        fullName: guessed.fullName,
        avatarUrl: guessed.avatarUrl ?? undefined,
        nationalityId: guessed.nationality?.id || guessed.nationalityId,
        nationalityName: guessed.nationality?.name,
        nationalityCode: guessed.nationality?.code,
        nationalityFlagEmoji: guessed.nationality?.flagEmoji,
        positionCategory: guessed.positionCategory,
        specificPosition: guessed.specificPosition ?? undefined,
        dateOfBirth: guessed.dateOfBirth
          ? typeof guessed.dateOfBirth === "string"
            ? guessed.dateOfBirth
            : guessed.dateOfBirth.toISOString()
          : undefined,
        currentClubName: guessedClubHistories?.find((c) => c.isCurrent)?.club?.name ?? undefined,
        clubIds: guessedClubIds,
        competitionIds: [],
      },
      targetPlayer,
      resolvedTargetClubs,
      targetCompetitionIds
    );

    const isCorrect = proximity.isCorrect;

    return {
      isValid: true,
      isCorrect,
      message: isCorrect ? "Correct! You identified the footballer!" : "Incorrect guess.",
      proximityFeedback: proximity,
      details: {
        isCorrect,
        guessedPlayerName: guessed.displayName || guessed.fullName,
      },
    };
  }
}
