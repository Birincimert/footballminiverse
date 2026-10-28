"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import type { GameDifficulty, GameMode, GameSeed } from "../../core";
import type {
  CandidatePlayerDto,
  CustomModeSettings,
  CustomValidationErrorCode,
  GridCell,
  LocalMultiplayerSetupConfig,
  LocalMultiplayerState,
  MultiplayerTeamId,
  TicTacToeBoard,
  TicTacToeDifficultySelection,
  TicTacToeMove,
  TicTacToeSession,
  TicTacToeValidationCode,
} from "../domain/types";
import {
  CUSTOM_SETTINGS_STORAGE_KEY,
  getDefaultCustomCriteriaIds,
  parseCustomModeSettings,
} from "../domain/criteria-pools";
import { evaluateLocalMultiplayerBoard } from "../domain/rules";
import { TicTacToeGenerator } from "../application/tic-tac-toe-generator";
import { TicTacToeValidator } from "../application/tic-tac-toe-validator";
import { TicTacToeService } from "../application/tic-tac-toe-service";
import { GameHeader } from "./GameHeader";
import { GameStats } from "./GameStats";
import { TicTacToeBoard as TicTacToeBoardView } from "./TicTacToeBoard";
import { PlayerSearchModal } from "./PlayerSearchModal";
import { GameCompletionModal } from "./GameCompletionModal";
import { MultiplayerSetupModal } from "./MultiplayerSetupModal";
import { MultiplayerScoreboard } from "./MultiplayerScoreboard";
import { MultiplayerRoundModal } from "./MultiplayerRoundModal";
import { CustomModeModal } from "./CustomModeModal";
import { useTranslation } from "@/lib/i18n";

const fallbackGenerator = new TicTacToeGenerator();
const fallbackValidator = new TicTacToeValidator();
const fallbackService = new TicTacToeService(fallbackGenerator, fallbackValidator);

function createEmptyCellOwners(): Array<Array<MultiplayerTeamId | null>> {
  return [
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ];
}

/**
 * Maps semantic validation error codes to localized strings
 */
function resolveValidationMessage(
  code: TicTacToeValidationCode | string | undefined,
  params: Record<string, string | number> | undefined,
  fallbackMessage: string | undefined,
  t: (key: string, params?: Record<string, string | number>) => string
): string {
  if (!code) return fallbackMessage || "";

  const codeMap: Record<string, string> = {
    MOVE_VALID: "game.ticTacToe.validation.moveValid",
    PLAYER_NOT_SELECTED: "game.ticTacToe.validation.playerNotSelected",
    PLAYER_NOT_FOUND: "game.ticTacToe.validation.playerNotFound",
    PLAYER_NOT_AT_CLUB: "game.ticTacToe.validation.playerNotAtClub",
    PLAYER_NOT_NATIONALITY: "game.ticTacToe.validation.playerNotNationality",
    PLAYER_NOT_IN_COMPETITION: "game.ticTacToe.validation.playerNotInCompetition",
    PLAYER_NOT_WON_COMPETITION: "game.ticTacToe.validation.playerNotWonCompetition",
    PLAYER_NOT_TROPHY: "game.ticTacToe.validation.playerNotTrophy",
    CELL_ALREADY_OCCUPIED: "game.ticTacToe.validation.cellAlreadyOccupied",
    DUPLICATE_PLAYER: "game.ticTacToe.validation.duplicatePlayer",
    INVALID_COORDINATES: "game.ticTacToe.validation.invalidCoordinates",
    CELL_NOT_FOUND: "game.ticTacToe.validation.cellNotFound",
  };

  const key = codeMap[code];
  if (key) {
    return t(key, params);
  }
  return fallbackMessage || code;
}

export function TicTacToeGame() {
  const { t } = useTranslation();
  const [difficultySelection, setDifficultySelection] =
    useState<TicTacToeDifficultySelection>("medium");
  const [mode, setMode] = useState<GameMode>("single-player");
  const [session, setSession] = useState<TicTacToeSession | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedCellCoords, setSelectedCellCoords] = useState<{
    row: number;
    col: number;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);
  const [hintMessage, setHintMessage] = useState<string | null>(null);
  const [hintLevel, setHintLevel] = useState<number>(0);

  // Singleplayer Session Elapsed Timer (starts on first meaningful game action)
  const [singleplayerElapsedMs, setSingleplayerElapsedMs] = useState<number>(0);
  const spTimerStartedAtRef = useRef<number | null>(null);

  // Custom Mode state & modal (SSR-safe lazy localStorage initializer)
  const [customCriteriaIds, setCustomCriteriaIds] = useState<string[]>(() => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const raw = window.localStorage.getItem(CUSTOM_SETTINGS_STORAGE_KEY);
        return parseCustomModeSettings(raw).enabledCriteriaIds;
      }
    } catch {
      // Ignore storage access errors
    }
    return getDefaultCustomCriteriaIds();
  });
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customServerError, setCustomServerError] = useState<CustomValidationErrorCode | null>(
    null
  );

  // Local Multiplayer state & setup modal
  const [isMultiplayerSetupOpen, setIsMultiplayerSetupOpen] = useState(false);
  const [multiplayerState, setMultiplayerState] = useState<LocalMultiplayerState>(() => ({
    config: {
      blueTeamName: "Blue Team",
      redTeamName: "Red Team",
      durationPreset: 30,
      customDurationValue: 45,
      customDurationUnit: "seconds",
      turnDurationSeconds: 30,
    },
    blueScore: 0,
    redScore: 0,
    roundNumber: 1,
    activeTeam: "BLUE",
    turnStartedAt: Date.now(),
    turnId: 1,
    roundStatus: "PLAYING",
    roundOutcome: null,
    winningCells: [],
    cellOwners: createEmptyCellOwners(),
  }));
  const [mpRemainingMs, setMpRemainingMs] = useState<number>(30000);
  const handledTurnTimeoutRef = useRef<number>(0);

  // Ensure Singleplayer timer starts on first meaningful action
  const ensureSingleplayerTimerStarted = useCallback(() => {
    if (mode === "local-multiplayer") return;
    if (spTimerStartedAtRef.current === null) {
      spTimerStartedAtRef.current = Date.now() - singleplayerElapsedMs;
    }
  }, [mode, singleplayerElapsedMs]);

  // Singleplayer wall-clock interval
  useEffect(() => {
    if (mode === "local-multiplayer" || !session || session.status === "COMPLETED") {
      return;
    }
    const interval = setInterval(() => {
      if (spTimerStartedAtRef.current !== null) {
        setSingleplayerElapsedMs(Math.max(0, Date.now() - spTimerStartedAtRef.current));
      }
    }, 250);
    return () => clearInterval(interval);
  }, [mode, session]);

  // Local Multiplayer turn countdown timer (real-time delta via Date.now())
  useEffect(() => {
    if (mode !== "local-multiplayer" || multiplayerState.roundStatus !== "PLAYING" || isGenerating) {
      return;
    }

    const tick = () => {
      const totalTurnMs = multiplayerState.config.turnDurationSeconds * 1000;
      const elapsed = Date.now() - multiplayerState.turnStartedAt;
      const remaining = Math.max(0, totalTurnMs - elapsed);
      setMpRemainingMs(remaining);

      if (remaining <= 0 && handledTurnTimeoutRef.current !== multiplayerState.turnId) {
        handledTurnTimeoutRef.current = multiplayerState.turnId;
        const nextTeam: MultiplayerTeamId =
          multiplayerState.activeTeam === "BLUE" ? "RED" : "BLUE";
        const nextTeamName =
          nextTeam === "BLUE"
            ? multiplayerState.config.blueTeamName
            : multiplayerState.config.redTeamName;

        setSelectedCellCoords(null);
        setFeedback({
          type: "error",
          message: t("game.ticTacToe.multiplayer.timeoutMessage", { team: nextTeamName }),
        });
        setMultiplayerState((prev) => ({
          ...prev,
          activeTeam: nextTeam,
          turnId: prev.turnId + 1,
          turnStartedAt: Date.now(),
        }));
        setMpRemainingMs(multiplayerState.config.turnDurationSeconds * 1000);
      }
    };

    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [
    mode,
    multiplayerState.roundStatus,
    multiplayerState.turnStartedAt,
    multiplayerState.turnId,
    multiplayerState.activeTeam,
    multiplayerState.config,
    isGenerating,
    t,
  ]);

  // Initialize board for mode and difficulty via authoritative server endpoints
  const loadBoard = useCallback(
    async (
      targetSelection: TicTacToeDifficultySelection,
      targetMode: GameMode,
      options?: {
        customSeed?: GameSeed;
        overrideCustomIds?: string[];
      }
    ) => {
      setIsGenerating(true);
      setFeedback(null);
      setHintMessage(null);
      setHintLevel(0);
      setSelectedCellCoords(null);
      setCustomServerError(null);

      // Reset Singleplayer timer for new board
      spTimerStartedAtRef.current = null;
      setSingleplayerElapsedMs(0);

      const baseDifficulty: GameDifficulty =
        targetSelection === "custom" ? "medium" : targetSelection;
      const activeCustomIds =
        targetSelection === "custom"
          ? options?.overrideCustomIds ?? customCriteriaIds
          : undefined;

      try {
        if (targetMode === "daily" && targetSelection !== "custom") {
          const res = await fetch(`/api/games/tic-tac-toe/daily?difficulty=${baseDifficulty}`);
          if (res.ok) {
            const json = await res.json();
            if (json.success && json.data.board) {
              const newSession = await fallbackService.createSession({
                difficulty: baseDifficulty,
                seed: json.data.seed,
                mode: "daily",
                board: json.data.board,
              });
              setSession(newSession);
              setIsGenerating(false);
              return;
            }
          }
        }

        // Server-side authoritative generation with full DB candidate validation
        const genRes = await fetch("/api/games/tic-tac-toe/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            seed: options?.customSeed,
            difficulty: baseDifficulty,
            mode: targetMode,
            customCriteriaIds: activeCustomIds,
          }),
        });

        const genJson = await genRes.json().catch(() => null);

        if (!genRes.ok && genRes.status === 422 && genJson?.error?.code) {
          const errCode = genJson.error.code as CustomValidationErrorCode;
          setCustomServerError(errCode);
          setIsCustomModalOpen(true);
          setIsGenerating(false);
          return;
        }

        if (genRes.ok && genJson) {
          const board: TicTacToeBoard | undefined =
            genJson.data?.board || genJson.data?.question?.content;
          if (genJson.success && board) {
            const newSession = await fallbackService.createSession({
              difficulty: baseDifficulty,
              seed: genJson.data.seed,
              mode: targetMode,
              board,
              customCriteriaIds: activeCustomIds,
            });
            setSession(newSession);
            if (targetMode === "local-multiplayer") {
              setMultiplayerState((prev) => ({
                ...prev,
                turnId: prev.turnId + 1,
                turnStartedAt: Date.now(),
                roundStatus: "PLAYING",
                roundOutcome: null,
                winningCells: [],
                cellOwners: createEmptyCellOwners(),
              }));
              setMpRemainingMs(multiplayerState.config.turnDurationSeconds * 1000);
            }
            setIsGenerating(false);
            return;
          }
        }

        // Fallback client generation if server unreachable
        const newSeed =
          options?.customSeed || `seed_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const generated = await fallbackGenerator.generate(
          {
            seed: newSeed,
            difficulty: baseDifficulty,
            mode: targetMode,
          },
          {
            customCriteriaIds: activeCustomIds,
          }
        );

        const newSession = await fallbackService.createSession({
          difficulty: baseDifficulty,
          seed: newSeed,
          mode: targetMode,
          board: generated.content,
          customCriteriaIds: activeCustomIds,
        });
        setSession(newSession);
      } catch (err: unknown) {
        console.error("Failed to load board:", err);
      } finally {
        setIsGenerating(false);
      }
    },
    [customCriteriaIds, multiplayerState.config.turnDurationSeconds]
  );

  // Initial load
  const initializedRef = useRef(false);
  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      loadBoard("medium", "single-player");
    }
  }, [loadBoard]);

  // Mode Switch
  const handleSwitchMode = (newMode: GameMode) => {
    setMode(newMode);
    if (newMode === "local-multiplayer") {
      // Localize default team names if still using initial defaults
      setMultiplayerState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          blueTeamName:
            prev.config.blueTeamName === "Blue Team"
              ? t("game.ticTacToe.multiplayer.blueTeamDefault")
              : prev.config.blueTeamName,
          redTeamName:
            prev.config.redTeamName === "Red Team"
              ? t("game.ticTacToe.multiplayer.redTeamDefault")
              : prev.config.redTeamName,
        },
        activeTeam: "BLUE",
        turnId: prev.turnId + 1,
        turnStartedAt: Date.now(),
        roundStatus: "PLAYING",
        roundOutcome: null,
        winningCells: [],
        cellOwners: createEmptyCellOwners(),
      }));
    }
    loadBoard(difficultySelection, newMode);
  };

  // Difficulty Switch
  const handleChangeDifficulty = (newSelection: TicTacToeDifficultySelection) => {
    setDifficultySelection(newSelection);
    if (newSelection === "custom") {
      loadBoard("custom", mode, { overrideCustomIds: customCriteriaIds });
      return;
    }
    loadBoard(newSelection, mode);
  };

  // Save Custom Mode Settings & Start Custom Game
  const handleSaveCustomSettings = (newCriteriaIds: string[]) => {
    setCustomCriteriaIds(newCriteriaIds);
    setDifficultySelection("custom");
    setIsCustomModalOpen(false);
    setCustomServerError(null);

    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const payload: CustomModeSettings = {
          version: 1,
          enabledCriteriaIds: newCriteriaIds,
          updatedAt: Date.now(),
        };
        window.localStorage.setItem(CUSTOM_SETTINGS_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch {
      // Ignore storage quota errors
    }

    loadBoard("custom", mode, { overrideCustomIds: newCriteriaIds });
  };

  // Start / Update Local Multiplayer Match Config
  const handleStartMultiplayerMatch = (newConfig: LocalMultiplayerSetupConfig) => {
    setIsMultiplayerSetupOpen(false);
    setMultiplayerState((prev) => ({
      ...prev,
      config: newConfig,
      turnId: prev.turnId + 1,
      turnStartedAt: Date.now(),
      roundStatus: "PLAYING",
      roundOutcome: null,
      winningCells: [],
      cellOwners: createEmptyCellOwners(),
    }));
    setMpRemainingMs(newConfig.turnDurationSeconds * 1000);
    loadBoard(difficultySelection, "local-multiplayer");
  };

  // Advance to Next Round in Local Multiplayer
  const handleNextMultiplayerRound = () => {
    const nextRoundNumber = multiplayerState.roundNumber + 1;
    const startingTeam: MultiplayerTeamId = nextRoundNumber % 2 === 0 ? "RED" : "BLUE";
    setMultiplayerState((prev) => ({
      ...prev,
      roundNumber: nextRoundNumber,
      activeTeam: startingTeam,
      turnId: prev.turnId + 1,
      turnStartedAt: Date.now(),
      roundStatus: "PLAYING",
      roundOutcome: null,
      winningCells: [],
      cellOwners: createEmptyCellOwners(),
    }));
    setMpRemainingMs(multiplayerState.config.turnDurationSeconds * 1000);
    loadBoard(difficultySelection, "local-multiplayer");
  };

  // Declare Draw in Local Multiplayer
  const handleDeclareMultiplayerDraw = () => {
    setSelectedCellCoords(null);
    setMultiplayerState((prev) => ({
      ...prev,
      roundStatus: "ROUND_OVER",
      roundOutcome: "DRAW",
      winningCells: [],
    }));
  };

  // Generate New Board
  const handleGenerateNewBoard = () => {
    loadBoard(difficultySelection, mode);
  };

  // Restart / Reset Current Board
  const handleRestart = async () => {
    if (!session) return;
    spTimerStartedAtRef.current = null;
    setSingleplayerElapsedMs(0);

    const resetSession = await fallbackService.createSession({
      difficulty: session.difficulty,
      seed: session.seed,
      mode: session.mode,
      board: {
        ...session.board,
        grid: session.board.grid.map((r) =>
          r.map((cell) => ({
            ...cell,
            occupiedBy: null,
            ownerTeam: null,
            status: "EMPTY" as const,
          }))
        ),
      },
    });
    setSession(resetSession);
    setSelectedCellCoords(null);
    setHintMessage(null);
    setHintLevel(0);
    if (mode === "local-multiplayer") {
      setMultiplayerState((prev) => ({
        ...prev,
        activeTeam: "BLUE",
        turnId: prev.turnId + 1,
        turnStartedAt: Date.now(),
        roundStatus: "PLAYING",
        roundOutcome: null,
        winningCells: [],
        cellOwners: createEmptyCellOwners(),
      }));
      setMpRemainingMs(multiplayerState.config.turnDurationSeconds * 1000);
    }
    setFeedback({
      type: "info",
      message: t("game.ticTacToe.validation.boardReset"),
    });
  };

  // Cell Selection Handler
  const handleSelectCell = (row: number, col: number) => {
    if (!session) return;
    if (mode === "local-multiplayer" && multiplayerState.roundStatus !== "PLAYING") {
      return;
    }
    const targetCell = session.board.grid[row][col];
    if (targetCell.occupiedBy !== null) {
      setFeedback({
        type: "info",
        message: t("game.ticTacToe.validation.cellAlreadyOccupied", {
          player: targetCell.occupiedBy.displayName,
        }),
      });
      return;
    }
    ensureSingleplayerTimerStarted();
    setSelectedCellCoords({ row, col });
    setFeedback(null);
    setHintMessage(null);
    setHintLevel(0);
  };

  // Helper to apply a validated move in either Singleplayer or Local Multiplayer
  const applyMoveOutcome = (
    row: number,
    col: number,
    player: CandidatePlayerDto,
    isValid: boolean,
    updatedGridFromServer?: GridCell[][],
    updatedStatsFromServer?: TicTacToeSession["stats"],
    isSingleplayerGameOver?: boolean,
    localizedValidationMessage?: string
  ) => {
    if (mode === "local-multiplayer") {
      const currentTeam = multiplayerState.activeTeam;
      const nextTeam: MultiplayerTeamId = currentTeam === "BLUE" ? "RED" : "BLUE";
      const currentTeamName =
        currentTeam === "BLUE"
          ? multiplayerState.config.blueTeamName
          : multiplayerState.config.redTeamName;
      const nextTeamName =
        nextTeam === "BLUE"
          ? multiplayerState.config.blueTeamName
          : multiplayerState.config.redTeamName;

      if (isValid && session) {
        const newCellOwners = multiplayerState.cellOwners.map((r, rIdx) =>
          r.map((owner, cIdx) => (rIdx === row && cIdx === col ? currentTeam : owner))
        );
        const newGrid: GridCell[][] = (updatedGridFromServer || session.board.grid).map(
          (r, rIdx) =>
            r.map((c, cIdx) => {
              if (rIdx === row && cIdx === col) {
                return {
                  ...c,
                  occupiedBy: player,
                  ownerTeam: currentTeam,
                  status: "OCCUPIED" as const,
                };
              }
              return {
                ...c,
                ownerTeam: newCellOwners[rIdx][cIdx],
              };
            })
        );

        const mpEval = evaluateLocalMultiplayerBoard(newGrid, newCellOwners);

        setSession((prev) =>
          prev
            ? {
                ...prev,
                board: { ...prev.board, grid: newGrid },
              }
            : null
        );
        setSelectedCellCoords(null);

        if (mpEval.isRoundOver) {
          setMultiplayerState((prev) => ({
            ...prev,
            blueScore: mpEval.outcome === "BLUE_WIN" ? prev.blueScore + 1 : prev.blueScore,
            redScore: mpEval.outcome === "RED_WIN" ? prev.redScore + 1 : prev.redScore,
            roundStatus: "ROUND_OVER",
            roundOutcome: mpEval.outcome,
            winningCells: mpEval.winningCells,
            cellOwners: newCellOwners,
          }));
        } else {
          setMultiplayerState((prev) => ({
            ...prev,
            activeTeam: nextTeam,
            turnId: prev.turnId + 1,
            turnStartedAt: Date.now(),
            cellOwners: newCellOwners,
          }));
          setMpRemainingMs(multiplayerState.config.turnDurationSeconds * 1000);
        }

        setFeedback({
          type: "success",
          message: t("game.ticTacToe.multiplayer.claimedMessage", {
            team: currentTeamName,
            player: player.displayName,
          }),
        });
      } else {
        // Wrong guess in Local Multiplayer -> switches turn immediately
        setSelectedCellCoords(null);
        setMultiplayerState((prev) => ({
          ...prev,
          activeTeam: nextTeam,
          turnId: prev.turnId + 1,
          turnStartedAt: Date.now(),
        }));
        setMpRemainingMs(multiplayerState.config.turnDurationSeconds * 1000);
        setFeedback({
          type: "error",
          message: `${localizedValidationMessage ? `${localizedValidationMessage} ` : ""}${t(
            "game.ticTacToe.multiplayer.wrongGuessMessage",
            { team: nextTeamName }
          )}`,
        });
      }
      return;
    }

    // Singleplayer / Daily handling
    const currentElapsed =
      spTimerStartedAtRef.current !== null
        ? Math.max(0, Date.now() - spTimerStartedAtRef.current)
        : singleplayerElapsedMs;
    setSingleplayerElapsedMs(currentElapsed);

    const moveRecord: TicTacToeMove = {
      timestamp: Date.now(),
      row,
      col,
      player,
      isValid,
      rejectionReason: isValid ? undefined : localizedValidationMessage,
    };

    if (isValid && updatedGridFromServer && updatedStatsFromServer) {
      setSession((prev) =>
        prev
          ? {
              ...prev,
              board: {
                ...prev.board,
                grid: updatedGridFromServer,
              },
              stats: {
                ...updatedStatsFromServer,
                elapsedMs: currentElapsed,
              },
              moveHistory: [...prev.moveHistory, moveRecord],
              status: isSingleplayerGameOver ? "COMPLETED" : "RUNNING",
              completedAt: isSingleplayerGameOver ? Date.now() : undefined,
            }
          : null
      );
      setSelectedCellCoords(null);
      setFeedback({
        type: "success",
        message: localizedValidationMessage || "",
      });
    } else if (!isValid && updatedStatsFromServer) {
      setSession((prev) =>
        prev
          ? {
              ...prev,
              stats: {
                ...updatedStatsFromServer,
                elapsedMs: currentElapsed,
              },
              moveHistory: [...prev.moveHistory, moveRecord],
            }
          : null
      );
      setSelectedCellCoords(null);
      setFeedback({
        type: "error",
        message: localizedValidationMessage || "",
      });
    }
  };

  // Player Selection from Search Modal (Authoritative Server Validation)
  const handleSelectPlayer = async (player: CandidatePlayerDto) => {
    if (!selectedCellCoords || !session) return;
    ensureSingleplayerTimerStarted();

    const { row, col } = selectedCellCoords;

    try {
      const apiRes = await fetch("/api/games/tic-tac-toe/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: session.board.id,
          row,
          col,
          player,
          currentGrid: session.board.grid,
          currentStats: session.stats,
        }),
      });

      if (apiRes.ok) {
        const resJson = await apiRes.json();
        if (resJson.success && resJson.data) {
          const validation = resJson.data;
          const localizedMessage = resolveValidationMessage(
            validation.code || (validation.isValid ? "MOVE_VALID" : undefined),
            validation.params || { player: player.displayName },
            validation.message,
            t
          );

          applyMoveOutcome(
            row,
            col,
            player,
            Boolean(validation.isValid),
            validation.updatedGrid,
            validation.updatedStats,
            Boolean(validation.isGameOver),
            localizedMessage
          );
          return;
        }
      }
    } catch {
      // Fallback to client service
    }

    const result = await fallbackService.submitMove(session, row, col, player);

    let code: TicTacToeValidationCode = result.isSuccess ? "MOVE_VALID" : "PLAYER_NOT_AT_CLUB";
    let params: Record<string, string | number> = { player: player.displayName };

    if (!result.isSuccess && session?.board?.grid?.[row]?.[col]) {
      const targetCell = session.board.grid[row][col];
      if (
        targetCell.rowCriterion.type === "COMPETITION" ||
        targetCell.colCriterion.type === "COMPETITION"
      ) {
        const compCrit =
          targetCell.rowCriterion.type === "COMPETITION"
            ? targetCell.rowCriterion
            : targetCell.colCriterion;
        code = "PLAYER_NOT_IN_COMPETITION";
        params = { player: player.displayName, competition: compCrit.label };
      } else if (
        targetCell.rowCriterion.type === "NATIONALITY" ||
        targetCell.colCriterion.type === "NATIONALITY"
      ) {
        const natCrit =
          targetCell.rowCriterion.type === "NATIONALITY"
            ? targetCell.rowCriterion
            : targetCell.colCriterion;
        code = "PLAYER_NOT_NATIONALITY";
        params = { player: player.displayName, nationality: natCrit.label };
      } else {
        const clubCrit =
          targetCell.rowCriterion.type === "CLUB"
            ? targetCell.rowCriterion
            : targetCell.colCriterion;
        code = "PLAYER_NOT_AT_CLUB";
        params = { player: player.displayName, club: clubCrit.label };
      }
    }

    const localizedMessage = resolveValidationMessage(code, params, result.message, t);
    applyMoveOutcome(
      row,
      col,
      player,
      result.isSuccess,
      result.session.board.grid,
      result.session.stats,
      result.isGameOver,
      localizedMessage
    );
  };

  // Request progressive hint for selected cell
  const handleRequestHint = async () => {
    if (!selectedCellCoords || !session) return;
    ensureSingleplayerTimerStarted();
    const { row, col } = selectedCellCoords;
    const targetCell = session.board.grid[row][col];
    const nextLevel = Math.min(hintLevel + 1, 3);

    try {
      const res = await fetch("/api/games/tic-tac-toe/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cell: targetCell, level: nextLevel }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data?.data?.clue) {
          setHintMessage(data.data.data.clue);
          setHintLevel(nextLevel);

          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  hintsUsed: prev.hintsUsed + 1,
                }
              : null
          );
          return;
        }
      }
    } catch {
      // Fallback
    }

    setHintMessage(
      t("game.ticTacToe.clue.fallback", {
        row: targetCell.rowCriterion.label,
        col: targetCell.colCriterion.label,
      })
    );
    setHintLevel(nextLevel);
  };

  if (isGenerating && !session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] gap-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-slate-300">
          {t("game.ticTacToe.generatingBoard")}
        </p>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const selectedCell =
    selectedCellCoords !== null
      ? session.board.grid[selectedCellCoords.row][selectedCellCoords.col]
      : null;

  return (
    <div className="flex flex-col items-center w-full max-w-4xl mx-auto px-2 sm:px-4 py-4 sm:py-6 select-none">
      {/* 1. Header & Controls */}
      <GameHeader
        title={session.board.title}
        description={session.board.description}
        difficulty={difficultySelection}
        mode={mode}
        onChangeDifficulty={handleChangeDifficulty}
        onOpenCustomSettings={() => setIsCustomModalOpen(true)}
        onOpenMultiplayerSetup={() => setIsMultiplayerSetupOpen(true)}
        onSwitchMode={handleSwitchMode}
        onGenerateNewBoard={handleGenerateNewBoard}
        onRestart={handleRestart}
        isGenerating={isGenerating}
      />

      {/* 2. Stats (Singleplayer/Daily) OR Scoreboard (Local Multiplayer) */}
      {mode === "local-multiplayer" ? (
        <MultiplayerScoreboard
          state={multiplayerState}
          remainingMs={mpRemainingMs}
          onDeclareDraw={handleDeclareMultiplayerDraw}
          onOpenSettings={() => setIsMultiplayerSetupOpen(true)}
        />
      ) : (
        <GameStats stats={session.stats} elapsedMs={singleplayerElapsedMs} />
      )}

      {/* 3. Feedback Banner */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`w-full max-w-2xl px-4 py-2.5 rounded-xl sm:rounded-2xl mb-3 text-center font-bold text-xs sm:text-sm border backdrop-blur-md transition-all duration-200 ${
            feedback.type === "success"
              ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-300 shadow-lg shadow-emerald-950/40 animate-cell-pop"
              : feedback.type === "error"
              ? "bg-rose-950/80 border-rose-500/50 text-rose-300 shadow-lg shadow-rose-950/40 animate-shake-x"
              : "bg-cyan-950/80 border-cyan-500/50 text-cyan-300 shadow-lg shadow-cyan-950/40 animate-cell-pop"
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <span>
              {feedback.type === "success" ? "⚽" : feedback.type === "error" ? "❌" : "ℹ️"}
            </span>
            <span>{feedback.message}</span>
          </div>
        </div>
      )}

      {/* 4. Active Hint Display */}
      {hintMessage && (
        <div
          role="status"
          aria-live="polite"
          className="w-full max-w-2xl px-4 py-2.5 rounded-xl sm:rounded-2xl mb-3 bg-amber-950/70 border border-amber-500/40 text-amber-200 text-xs sm:text-sm flex items-center justify-between gap-3 shadow-md animate-cell-pop"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base sm:text-lg shrink-0">💡</span>
            <span className="truncate">
              <strong className="text-amber-400 font-black">
                {t("game.ticTacToe.clue.title", { level: hintLevel })}
              </strong>{" "}
              {hintMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setHintMessage(null)}
            className="text-xs text-amber-400 hover:text-amber-200 px-2.5 py-1 rounded-lg bg-amber-900/50 font-bold shrink-0 cursor-pointer"
          >
            {t("game.ticTacToe.actions.dismiss")}
          </button>
        </div>
      )}

      {/* 5. Main 3x3 Tic-Tac-Toe Board */}
      <div className="w-full relative my-2">
        <TicTacToeBoardView
          board={session.board}
          grid={session.board.grid}
          selectedCellCoords={selectedCellCoords}
          winningCells={mode === "local-multiplayer" ? multiplayerState.winningCells : undefined}
          onSelectCell={handleSelectCell}
        />
      </div>

      {/* 6. Context Action Bar (Hint button when cell is selected) */}
      {selectedCellCoords && (
        <div className="flex items-center gap-2.5 mt-3 animate-cell-pop">
          <button
            type="button"
            onClick={handleRequestHint}
            className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95"
          >
            <span>
              💡{" "}
              {t("game.ticTacToe.actions.requestClue", {
                remaining: 3 - hintLevel,
              })}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedCellCoords(null)}
            className="px-3.5 py-2 rounded-xl bg-surface-elevated hover:bg-surface-overlay text-muted-foreground hover:text-foreground text-xs font-bold transition-all cursor-pointer active:scale-95"
          >
            {t("game.ticTacToe.actions.cancelSelection")}
          </button>
        </div>
      )}

      {/* 7. Instructions */}
      <div className="mt-6 text-center text-xs text-muted-foreground/80 max-w-md leading-relaxed px-2">
        <p>{t("game.ticTacToe.instructions")}</p>
      </div>

      {/* 8. Search Modal */}
      {selectedCellCoords && selectedCell && (
        <PlayerSearchModal
          isOpen={true}
          rowCriterion={selectedCell.rowCriterion}
          colCriterion={selectedCell.colCriterion}
          onSelectPlayer={handleSelectPlayer}
          onClose={() => setSelectedCellCoords(null)}
        />
      )}

      {/* 9. Singleplayer / Daily Completion Modal */}
      {mode !== "local-multiplayer" && session.status === "COMPLETED" && (
        <GameCompletionModal
          isOpen={true}
          stats={session.stats}
          grid={session.board.grid}
          moveHistory={session.moveHistory}
          elapsedMs={singleplayerElapsedMs}
          onSwitchBoard={handleGenerateNewBoard}
          onRestart={handleRestart}
        />
      )}

      {/* 10. Local Multiplayer Setup Modal */}
      <MultiplayerSetupModal
        isOpen={isMultiplayerSetupOpen}
        initialConfig={multiplayerState.config}
        onStartMatch={handleStartMultiplayerMatch}
        onClose={() => setIsMultiplayerSetupOpen(false)}
      />

      {/* 11. Local Multiplayer Round Over Modal */}
      <MultiplayerRoundModal
        isOpen={mode === "local-multiplayer" && multiplayerState.roundStatus === "ROUND_OVER"}
        state={multiplayerState}
        onNextRound={handleNextMultiplayerRound}
        onOpenSettings={() => setIsMultiplayerSetupOpen(true)}
      />

      {/* 12. Custom Mode Settings Modal */}
      {isCustomModalOpen && (
        <CustomModeModal
          key={customCriteriaIds.join(",")}
          isOpen={true}
          enabledCriteriaIds={customCriteriaIds}
          serverErrorCode={customServerError}
          onSaveAndPlay={handleSaveCustomSettings}
          onClose={() => {
            setIsCustomModalOpen(false);
            setCustomServerError(null);
          }}
        />
      )}
    </div>
  );
}
