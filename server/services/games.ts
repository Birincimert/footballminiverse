/**
 * FootballMiniverse Games - Server Service Singletons
 * Initialized with database-backed query services.
 * Server-only boundary.
 */

import {
  dailyChallengeService,
  difficultyService,
  gameGenerationService,
  gameValidationService,
  hintService,
} from "../../features/games/core";
import {
  TicTacToeGenerator,
  TicTacToeHintProvider,
  TicTacToeService,
  TicTacToeValidator,
} from "../../features/games/football-tic-tac-toe";
import {
  GuessThePlayerGenerator,
  GuessThePlayerService,
  GuessThePlayerValidator,
} from "../../features/games/guess-the-player";
import { fallbackPlayerRepo, playerRepository, ticTacToeQueryService } from "./football-data";

// 1. Instantiate Tic-Tac-Toe Services
export const ticTacToeGenerator = new TicTacToeGenerator(ticTacToeQueryService);
export const ticTacToeValidator = new TicTacToeValidator(ticTacToeQueryService);
export const ticTacToeHintProvider = new TicTacToeHintProvider(ticTacToeQueryService);
export const ticTacToeService = new TicTacToeService(ticTacToeGenerator, ticTacToeValidator);

// 2. Instantiate Guess the Player Services
export const guessThePlayerGenerator = new GuessThePlayerGenerator(playerRepository, fallbackPlayerRepo);
export const guessThePlayerValidator = new GuessThePlayerValidator(playerRepository, fallbackPlayerRepo);
export const guessThePlayerService = new GuessThePlayerService(
  guessThePlayerGenerator,
  guessThePlayerValidator
);

// 3. Register with Platform Foundation Orchestrators
gameGenerationService.registerGenerator(ticTacToeGenerator);
gameGenerationService.registerGenerator(guessThePlayerGenerator);

gameValidationService.registerValidator(ticTacToeValidator);
gameValidationService.registerValidator(guessThePlayerValidator);

hintService.registerProvider(ticTacToeHintProvider);

// 4. Export Platform Services
export {
  dailyChallengeService,
  difficultyService,
  gameGenerationService,
  gameValidationService,
  hintService,
};

