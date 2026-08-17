/**
 * Game Engine Foundation - Daily Challenge Application Service
 * Deterministic date-based seed calculation and streak handling.
 */

import type { IDailyChallengeService } from "../domain/contracts";
import type { GameType, StreakInfo } from "../domain/types";

export class DailyChallengeService implements IDailyChallengeService {
  /**
   * Generates a deterministic date key in YYYY-MM-DD format (UTC).
   */
  getDailyDateKey(date: Date = new Date()): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    const day = String(date.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * Generates a deterministic daily seed scoped to the game type and date.
   */
  getDailySeed(date: Date = new Date(), gameType?: GameType): string {
    const dateKey = this.getDailyDateKey(date);
    return gameType ? `daily:${gameType}:${dateKey}` : `daily:${dateKey}`;
  }

  /**
   * Validates if a string is a valid YYYY-MM-DD date key.
   */
  isDateKeyValid(dateKey: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
    const [y, m, d] = dateKey.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return (
      date.getUTCFullYear() === y &&
      date.getUTCMonth() + 1 === m &&
      date.getUTCDate() === d
    );
  }

  /**
   * Calculates the next streak state after playing a daily puzzle.
   */
  calculateNextStreak(currentStreakInfo: StreakInfo, playedDateKey: string): StreakInfo {
    const { currentStreak, maxStreak, lastPlayedDateKey } = currentStreakInfo;

    if (!lastPlayedDateKey) {
      return {
        currentStreak: 1,
        maxStreak: Math.max(1, maxStreak),
        lastPlayedDateKey: playedDateKey,
      };
    }

    if (lastPlayedDateKey === playedDateKey) {
      // Already played today, no change
      return currentStreakInfo;
    }

    const prevDate = new Date(`${lastPlayedDateKey}T00:00:00Z`);
    const currDate = new Date(`${playedDateKey}T00:00:00Z`);
    const diffMs = currDate.getTime() - prevDate.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      // Consecutive day! Increment streak
      const newCurrent = currentStreak + 1;
      return {
        currentStreak: newCurrent,
        maxStreak: Math.max(newCurrent, maxStreak),
        lastPlayedDateKey: playedDateKey,
      };
    }

    if (diffDays > 1) {
      // Streak broken, reset to 1
      return {
        currentStreak: 1,
        maxStreak,
        lastPlayedDateKey: playedDateKey,
      };
    }

    // Played a past puzzle
    return currentStreakInfo;
  }
}

export const dailyChallengeService = new DailyChallengeService();
