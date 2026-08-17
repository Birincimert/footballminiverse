/**
 * Career Resolver Domain Service
 * Pure business logic for resolving a normalized chronological player career timeline.
 * Following docs/handbook/09_FOOTBALL_DOMAIN.md #30-32
 */

import type { Appearance, Player, PlayerClubHistory, Transfer } from "../entities";
import type { CareerTimelineEntry, PlayerCareer } from "../value-objects";

export interface ResolveCareerInput {
  player: Player;
  clubHistory?: PlayerClubHistory[];
  transfers?: Transfer[];
  appearances?: Appearance[];
}

export class CareerResolver {
  /**
   * Resolves a clean, chronological player career from available relations.
   * Deterministic: same input => same output.
   */
  public static resolve(input: ResolveCareerInput): PlayerCareer {
    const { player, clubHistory = [], transfers = [], appearances = [] } = input;

    // Build appearance & goal counts by clubId
    const clubAppearances = new Map<string, { appearances: number; goals: number }>();
    for (const app of appearances) {
      const clubId = app.playerClubId || app.playerCurrentClubId;
      if (!clubId) continue;
      const current = clubAppearances.get(clubId) || { appearances: 0, goals: 0 };
      current.appearances += 1;
      current.goals += app.goals || 0;
      clubAppearances.set(clubId, current);
    }

    // Index transfers by target club and year for metadata enrichment
    const transferMap = new Map<string, Transfer>();
    for (const tr of transfers) {
      const key = `${tr.toClubId}_${tr.transferYear}`;
      if (!transferMap.has(key)) {
        transferMap.set(key, tr);
      }
    }

    // Process player club histories
    const rawEntries: CareerTimelineEntry[] = [];

    if (clubHistory.length > 0) {
      for (const pc of clubHistory) {
        const stats = clubAppearances.get(pc.clubId);
        const matchingTransfer =
          transferMap.get(`${pc.clubId}_${pc.startYear}`) ||
          transfers.find((t) => t.toClubId === pc.clubId);

        rawEntries.push({
          clubId: pc.clubId,
          clubName: pc.club?.name || pc.clubId,
          clubShortName: pc.club?.shortName,
          clubLogoUrl: pc.club?.logoUrl,
          countryId: pc.club?.countryId,
          startYear: pc.startYear,
          endYear: pc.endYear,
          startDate: pc.startDate,
          endDate: pc.endDate,
          isCurrent: pc.isCurrent,
          isLoan: matchingTransfer ? matchingTransfer.isLoan : false,
          isFree: matchingTransfer ? matchingTransfer.isFree : false,
          transferFee: matchingTransfer?.fee ?? null,
          shirtNumber: pc.shirtNumber,
          appearancesCount: stats?.appearances ?? 0,
          goalsCount: stats?.goals ?? 0,
        });
      }
    } else if (transfers.length > 0) {
      // Fallback if club history is empty but transfers exist
      const sortedTransfers = [...transfers].sort((a, b) => {
        if (a.transferYear !== b.transferYear) return a.transferYear - b.transferYear;
        const dateA = a.transferDate ? new Date(a.transferDate).getTime() : 0;
        const dateB = b.transferDate ? new Date(b.transferDate).getTime() : 0;
        return dateA - dateB;
      });

      for (let i = 0; i < sortedTransfers.length; i++) {
        const tr = sortedTransfers[i];
        const nextTr = sortedTransfers[i + 1];
        const stats = clubAppearances.get(tr.toClubId);

        rawEntries.push({
          clubId: tr.toClubId,
          clubName: tr.toClub?.name || tr.toClubId,
          clubShortName: tr.toClub?.shortName,
          clubLogoUrl: tr.toClub?.logoUrl,
          countryId: tr.toClub?.countryId,
          startYear: tr.transferYear,
          endYear: nextTr ? nextTr.transferYear : null,
          startDate: tr.transferDate,
          endDate: nextTr?.transferDate,
          isCurrent: i === sortedTransfers.length - 1 && !player.isRetired,
          isLoan: tr.isLoan,
          isFree: tr.isFree,
          transferFee: tr.fee ?? null,
          appearancesCount: stats?.appearances ?? 0,
          goalsCount: stats?.goals ?? 0,
        });
      }
    } else if (player.currentClubId) {
      // Fallback single current club
      rawEntries.push({
        clubId: player.currentClubId,
        clubName: player.currentClubId,
        startYear: player.createdAt.getFullYear(),
        endYear: null,
        isCurrent: !player.isRetired,
        isLoan: false,
        isFree: false,
      });
    }

    // Sort chronologically by startYear, then startDate
    rawEntries.sort((a, b) => {
      if (a.startYear !== b.startYear) {
        return a.startYear - b.startYear;
      }
      const timeA = a.startDate ? new Date(a.startDate).getTime() : 0;
      const timeB = b.startDate ? new Date(b.startDate).getTime() : 0;
      return timeA - timeB;
    });

    // Merge consecutive identical clubs if redundant
    const timeline: CareerTimelineEntry[] = [];
    for (const entry of rawEntries) {
      const last = timeline[timeline.length - 1];
      if (last && last.clubId === entry.clubId && last.isLoan === entry.isLoan) {
        // Extend tenure
        if (entry.endYear && (!last.endYear || entry.endYear > last.endYear)) {
          last.endYear = entry.endYear;
        }
        if (entry.isCurrent) {
          last.isCurrent = true;
        }
        last.appearancesCount = (last.appearancesCount || 0) + (entry.appearancesCount || 0);
        last.goalsCount = (last.goalsCount || 0) + (entry.goalsCount || 0);
      } else {
        timeline.push({ ...entry });
      }
    }

    const uniqueClubIds = new Set(timeline.map((t) => t.clubId));
    const currentClub = timeline.find((t) => t.isCurrent) || null;

    return {
      playerId: player.id,
      playerDisplayName: player.displayName || player.fullName,
      timeline,
      currentClub,
      totalClubs: uniqueClubIds.size,
      isRetired: player.isRetired,
    };
  }
}
