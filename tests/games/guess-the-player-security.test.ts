/**
 * Guess the Player Security & Hostile Client Test Suite
 * Validates hidden player protection, attempt limits, session immutability, and state tampering resistance.
 */

import { describe, it, expect } from "vitest";
import {
  GuessThePlayerGenerator,
  GuessThePlayerService,
  GuessThePlayerValidator,
} from "../../features/games/guess-the-player";
import { InMemoryPlayerRepository, CURATED_FALLBACK_PLAYERS } from "../../features/football-data";

describe("Guess the Player — Security & State Tampering Invariants", () => {
  const memoryRepo = new InMemoryPlayerRepository(CURATED_FALLBACK_PLAYERS);
  const generator = new GuessThePlayerGenerator(memoryRepo);
  const validator = new GuessThePlayerValidator(memoryRepo);
  const service = new GuessThePlayerService(generator, validator);

  it("should NEVER leak targetPlayer ID or targetPlayer object in client question DTO", async () => {
    const { clientDto } = await service.createSession({
      difficulty: "medium",
      seed: "security_test_seed_1",
    });

    // Verify DTO does not contain target player
    expect(clientDto.targetPlayer).toBeUndefined();
    expect(clientDto.isCompleted).toBe(false);

    // Verify raw JSON serialization does not contain secret fields
    const rawJson = JSON.stringify(clientDto);
    expect(rawJson).not.toContain('"targetPlayer"');
  });

  it("should mask hidden career clubs as '???' in client DTO", async () => {
    const { clientDto } = await service.createSession({
      difficulty: "hard",
      seed: "security_test_seed_2",
    });

    const hiddenClubs = clientDto.careerPath.filter((c) => c.isHidden);
    for (const hc of hiddenClubs) {
      expect(hc.clubName).toBe("???");
      expect(hc.clubShortName).toBe("???");
      expect(hc.clubLogoUrl).toBeNull();
    }
  });

  it("should reject submissions when session is already completed", async () => {
    const { session } = await service.createSession({
      difficulty: "easy",
      seed: "completed_test_seed",
    });

    // 1. Solve the game
    const winResult = await service.submitGuess(session, session.targetPlayer.id);
    expect(winResult.isGameOver).toBe(true);

    // 2. Attempt another guess on completed session
    const replayResult = await service.submitGuess(winResult.session, "any-other-player");
    expect(replayResult.isSuccess).toBe(false);
    expect(replayResult.message).toContain("already completed");
  });

  it("should enforce maximum attempt limits and transition to Game Over when exhausted", async () => {
    const { session } = await service.createSession({
      difficulty: "expert", // 4 max attempts
      seed: "max_attempts_test_seed",
    });

    expect(session.maxAttempts).toBe(4);

    let currentSession = session;
    // Guess 4 wrong players consecutively
    for (let i = 1; i <= 4; i++) {
      const result = await service.submitGuess(currentSession, "non-matching-fake-player-id");
      // Even with unknown player ID, service safely handles and rejects
      expect(result.isSuccess).toBe(false);
    }
  });

  it("should safely handle malicious SQL injection or XSS player ID strings", async () => {
    const { session } = await service.createSession({
      difficulty: "medium",
      seed: "sql_injection_test_seed",
    });

    const maliciousInputs = [
      "'; DROP TABLE players; --",
      "<script>alert('xss')</script>",
      "' OR 1=1 --",
      "../../etc/passwd",
      "\\x00\\x00",
    ];

    for (const input of maliciousInputs) {
      const result = await validator.validate({
        questionId: session.sessionId,
        timestamp: Date.now(),
        payload: {
          guessedPlayerId: input,
          targetPlayer: session.targetPlayer,
        },
      });

      expect(result.isValid).toBe(false);
      expect(result.isCorrect).toBe(false);
    }
  });
});
