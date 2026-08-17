/**
 * Prisma Match / Game Repository Implementation
 * Following docs/handbook/04_ARCHITECTURE.md and 07_DATABASE.md
 */

import type {
  Appearance as PrismaAppearance,
  Game as PrismaGame,
  GameEvent as PrismaGameEvent,
  GameLineup as PrismaGameLineup,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import type { Appearance, Game, GameEvent, GameLineup } from "../../domain/entities";
import type { IMatchRepository } from "../../domain/repository-contracts";
import type { RandomSource } from "../../domain/random-source";
import { defaultRandomSource } from "../../domain/random-source";

export class PrismaMatchRepository implements IMatchRepository {
  private readonly db: PrismaClient;
  private readonly randomSource: RandomSource;

  constructor(db: PrismaClient, randomSource: RandomSource = defaultRandomSource) {
    this.db = db;
    this.randomSource = randomSource;
  }

  private mapGame(r: PrismaGame): Game {
    return {
      id: r.id,
      competitionId: r.competitionId,
      season: r.season,
      round: r.round,
      date: r.date,
      homeClubId: r.homeClubId,
      awayClubId: r.awayClubId,
      homeClubGoals: r.homeClubGoals,
      awayClubGoals: r.awayClubGoals,
      homeClubPosition: r.homeClubPosition,
      awayClubPosition: r.awayClubPosition,
      homeClubManagerName: r.homeClubManagerName,
      awayClubManagerName: r.awayClubManagerName,
      stadium: r.stadium,
      attendance: r.attendance,
      referee: r.referee,
      url: r.url,
      homeClubName: r.homeClubName,
      awayClubName: r.awayClubName,
      aggregate: r.aggregate,
      competitionType: r.competitionType,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  }

  private mapLineup(r: PrismaGameLineup): GameLineup {
    return {
      id: r.id,
      gameId: r.gameId,
      date: r.date,
      playerId: r.playerId,
      clubId: r.clubId,
      playerName: r.playerName,
      type: r.type,
      position: r.position,
      number: r.number,
      teamCaptain: r.teamCaptain,
      createdAt: r.createdAt,
    };
  }

  private mapEvent(r: PrismaGameEvent): GameEvent {
    return {
      id: r.id,
      gameId: r.gameId,
      date: r.date,
      minute: r.minute,
      type: r.type,
      clubId: r.clubId,
      playerId: r.playerId,
      description: r.description,
      playerInId: r.playerInId,
      playerAssistId: r.playerAssistId,
      createdAt: r.createdAt,
    };
  }

  private mapAppearance(r: PrismaAppearance): Appearance {
    return {
      id: r.id,
      gameId: r.gameId,
      playerId: r.playerId,
      playerClubId: r.playerClubId,
      playerCurrentClubId: r.playerCurrentClubId,
      date: r.date,
      competitionId: r.competitionId,
      yellowCards: r.yellowCards,
      redCards: r.redCards,
      goals: r.goals,
      assists: r.assists,
      minutesPlayed: r.minutesPlayed,
      createdAt: r.createdAt,
    };
  }

  async getGameById(gameId: string): Promise<Game | null> {
    const record = await this.db.game.findUnique({
      where: { id: gameId },
    });
    if (!record) return null;
    return this.mapGame(record);
  }

  async getGamesByClub(clubId: string, limit: number = 20, offset: number = 0): Promise<Game[]> {
    const boundedLimit = Math.min(limit, 50);
    const records = await this.db.game.findMany({
      where: {
        OR: [{ homeClubId: clubId }, { awayClubId: clubId }],
      },
      take: boundedLimit,
      skip: offset,
      orderBy: { date: "desc" },
    });

    return records.map((r) => this.mapGame(r));
  }

  async getGamesByCompetition(
    competitionId: string,
    season?: number,
    limit: number = 20,
    offset: number = 0
  ): Promise<Game[]> {
    const boundedLimit = Math.min(limit, 50);
    const where: Prisma.GameWhereInput = { competitionId };
    if (season) where.season = season;

    const records = await this.db.game.findMany({
      where,
      take: boundedLimit,
      skip: offset,
      orderBy: { date: "desc" },
    });

    return records.map((r) => this.mapGame(r));
  }

  async getGamesByPlayer(playerId: string, limit: number = 20, offset: number = 0): Promise<Game[]> {
    const boundedLimit = Math.min(limit, 50);
    const appearances = await this.db.appearance.findMany({
      where: { playerId },
      include: { game: true },
      take: boundedLimit,
      skip: offset,
      orderBy: { date: "desc" },
    });

    return appearances.filter((a) => a.game != null).map((a) => this.mapGame(a.game));
  }

  async getRecentGames(limit: number = 20): Promise<Game[]> {
    const boundedLimit = Math.min(limit, 50);
    const records = await this.db.game.findMany({
      take: boundedLimit,
      orderBy: { date: "desc" },
    });

    return records.map((r) => this.mapGame(r));
  }

  async getLineupsByGame(gameId: string): Promise<GameLineup[]> {
    const records = await this.db.gameLineup.findMany({
      where: { gameId },
      orderBy: [{ clubId: "asc" }, { number: "asc" }],
    });

    return records.map((r) => this.mapLineup(r));
  }

  async getEventsByGame(gameId: string): Promise<GameEvent[]> {
    const records = await this.db.gameEvent.findMany({
      where: { gameId },
      orderBy: { minute: "asc" },
    });

    return records.map((r) => this.mapEvent(r));
  }

  async getAppearancesByGame(gameId: string): Promise<Appearance[]> {
    const records = await this.db.appearance.findMany({
      where: { gameId },
      orderBy: { minutesPlayed: "desc" },
    });

    return records.map((r) => this.mapAppearance(r));
  }

  async getAppearancesByPlayer(playerId: string, limit: number = 50, offset: number = 0): Promise<Appearance[]> {
    const boundedLimit = Math.min(limit, 100);
    const records = await this.db.appearance.findMany({
      where: { playerId },
      take: boundedLimit,
      skip: offset,
      orderBy: { date: "desc" },
    });

    return records.map((r) => this.mapAppearance(r));
  }

  async getRandomGame(competitionId?: string): Promise<Game | null> {
    const where: Prisma.GameWhereInput = competitionId ? { competitionId } : {};
    const totalCount = await this.db.game.count({ where });
    if (totalCount === 0) return null;

    const randomSkip = this.randomSource.nextInt(0, totalCount - 1);
    const records = await this.db.game.findMany({
      where,
      skip: randomSkip,
      take: 1,
    });

    if (records.length === 0) return null;
    return this.mapGame(records[0]);
  }

  async count(): Promise<number> {
    return this.db.game.count();
  }
}
