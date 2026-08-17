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
import { ticTacToeQueryService } from "./football-data";

// 1. Instantiate Tic-Tac-Toe Services
export const ticTacToeGenerator = new TicTacToeGenerator(ticTacToeQueryService);
export const ticTacToeValidator = new TicTacToeValidator(ticTacToeQueryService);
export const ticTacToeHintProvider = new TicTacToeHintProvider(ticTacToeQueryService);
export const ticTacToeService = new TicTacToeService(ticTacToeGenerator, ticTacToeValidator);

// 2. Register with Platform Foundation Orchestrators
gameGenerationService.registerGenerator(ticTacToeGenerator);
gameValidationService.registerValidator(ticTacToeValidator);
hintService.registerProvider(ticTacToeHintProvider);

// 3. Export Platform Services
export {
  dailyChallengeService,
  difficultyService,
  gameGenerationService,
  gameValidationService,
  hintService,
};
