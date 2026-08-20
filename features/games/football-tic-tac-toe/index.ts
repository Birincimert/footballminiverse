/**
 * Football Tic-Tac-Toe - Public Feature Interface
 * Authoritative module boundary per docs/handbook/04_ARCHITECTURE.md
 */

// Domain Types
export type {
  CandidatePlayerDto,
  CellCriterion,
  CellStatus,
  CriterionType,
  GridCell,
  TicTacToeBoard,
  TicTacToeMove,
  TicTacToeSession,
  TicTacToeStats,
} from "./domain/types";

// Domain Rules
export {
  calculateGameStats,
  calculateTicTacToeStats,
  checkCompletedLines,
  checkPlayerEligibleForCell,
  checkPlayerSatisfiesCriterion,
  evaluateBoardState,
  evaluateCompletedLines,
  isBoardFullyClaimed,
} from "./domain/rules";

// Criteria Catalogs
export {
  COMPETITION_CRITERIA,
  POSITION_CRITERIA,
  TIER_1_CLUBS,
  TIER_1_NATIONS,
  TIER_2_CLUBS,
  TIER_2_NATIONS,
  getCriteriaPoolForDifficulty,
  type CriteriaPoolBundle,
} from "./domain/criteria-pools";

// Application Layer
export {
  TicTacToeGenerator,
  hashSeed,
  type TicTacToeGeneratorOptions,
} from "./application/tic-tac-toe-generator";
export {
  TicTacToeValidator,
  type TicTacToeMovePayload,
  type TicTacToeValidationResult,
} from "./application/tic-tac-toe-validator";
export {
  TicTacToeHintProvider,
  type TicTacToeHintData,
} from "./application/tic-tac-toe-hint-provider";
export {
  TicTacToeService,
  type SubmitMoveResult,
} from "./application/tic-tac-toe-service";

// UI Components
export { TicTacToeGame } from "./components/TicTacToeGame";
export { TicTacToeBoard as TicTacToeBoardView } from "./components/TicTacToeBoard";
export { PlayerSearchModal } from "./components/PlayerSearchModal";
export { GameHeader } from "./components/GameHeader";
export { GameStats } from "./components/GameStats";
export { GameCompletionModal } from "./components/GameCompletionModal";
export { GridCellView } from "./components/GridCellView";
export { PlayerAvatar, type PlayerAvatarProps } from "../../../components/football";

