import { describe, expect, it } from "vitest";
import { MediaIdentityMatcher } from "../../features/media";
import type { EntityTarget, MediaCandidateItem } from "../../features/media";

describe("MediaIdentityMatcher", () => {
  const matcher = new MediaIdentityMatcher();

  it("confirms strong match (score >= 0.85) for exact player name with football keywords, club, and nationality", () => {
    const entity: EntityTarget = {
      entityType: "PLAYER",
      entityId: "p-messi",
      name: "Lionel Messi",
      clubName: "Inter Miami",
      countryName: "Argentina",
      birthYear: 1987,
    };

    const candidate: MediaCandidateItem = {
      id: "cand-1",
      title: "Lionel Messi playing association football for Inter Miami Argentina match 1987",
      url: "https://example.com/messi.jpg",
      license: "cc0",
      provider: "wikimedia",
      source: "wikimedia",
      tags: ["association football", "soccer", "argentina", "inter miami", "1987 births"],
    };

    const result = matcher.matchCandidate(entity, candidate);
    expect(result.isMatch).toBe(true);
    expect(result.totalScore).toBeGreaterThanOrEqual(0.85);
    expect(result.needsReview).toBe(false);
  });

  it("disqualifies candidate with explicit birth year contradiction", () => {
    const entity: EntityTarget = {
      entityType: "PLAYER",
      entityId: "p-young",
      name: "Ashley Young",
      birthYear: 1985,
    };

    const candidate: MediaCandidateItem = {
      id: "cand-year-mismatch",
      title: "Ashley Young (born 1920) historical portrait",
      url: "https://example.com/young1920.jpg",
      license: "cc0",
      provider: "wikimedia",
      source: "wikimedia",
      tags: ["portrait", "born 1920"],
    };

    const result = matcher.matchCandidate(entity, candidate);
    expect(result.isMatch).toBe(false);
    expect(result.totalScore).toBe(0);
    expect(result.disqualificationReason).toContain("Birth year mismatch");
  });

  it("marks ambiguous player match as NEEDS_REVIEW", () => {
    const entity: EntityTarget = {
      entityType: "PLAYER",
      entityId: "p-smith",
      name: "John Smith",
    };

    const candidate: MediaCandidateItem = {
      id: "cand-2",
      title: "John Smith portrait session",
      url: "https://example.com/smith.jpg",
      license: "cc0",
      provider: "openverse",
      source: "wikimedia",
      tags: ["portrait", "photo"],
    };

    const result = matcher.matchCandidate(entity, candidate);
    expect(result.isMatch).toBe(false);
    expect(result.needsReview).toBe(true);
    expect(result.totalScore).toBeGreaterThanOrEqual(0.40);
    expect(result.totalScore).toBeLessThan(0.75);
  });

  it("disqualifies candidate containing unrelated sport keyword (e.g. rugby or basketball)", () => {
    const entity: EntityTarget = {
      entityType: "PLAYER",
      entityId: "p-jordan",
      name: "Michael Jordan",
    };

    const candidate: MediaCandidateItem = {
      id: "cand-3",
      title: "Michael Jordan basketball dunk in NBA finals",
      url: "https://example.com/jordan.jpg",
      license: "cc0",
      provider: "openverse",
      source: "wikimedia",
      tags: ["basketball", "nba", "chicago"],
    };

    const result = matcher.matchCandidate(entity, candidate);
    expect(result.isMatch).toBe(false);
    expect(result.totalScore).toBe(0);
    expect(result.disqualificationReason).toContain("basketball");
  });

  it("scores club match with logo/crest keywords and country origin", () => {
    const entity: EntityTarget = {
      entityType: "CLUB",
      entityId: "c-barcelona",
      name: "FC Barcelona",
      countryName: "Spain",
    };

    const candidate: MediaCandidateItem = {
      id: "cand-4",
      title: "FC Barcelona official logo crest shield Spain",
      url: "https://example.com/barca.png",
      license: "pdm",
      provider: "openverse",
      source: "wikimedia",
      tags: ["football", "crest", "spain"],
    };

    const result = matcher.matchCandidate(entity, candidate);
    expect(result.isMatch).toBe(true);
    expect(result.totalScore).toBeGreaterThanOrEqual(0.75);
  });

  it("scores country flag match with national team tags", () => {
    const entity: EntityTarget = {
      entityType: "COUNTRY",
      entityId: "BR",
      name: "Brazil",
      countryCode: "BR",
    };

    const candidate: MediaCandidateItem = {
      id: "cand-5",
      title: "National Flag of Brazil vector emblem",
      url: "https://example.com/brazil.png",
      license: "pdm",
      provider: "openverse",
      source: "wikimedia",
      tags: ["flag", "national", "brazil", "br"],
    };

    const result = matcher.matchCandidate(entity, candidate);
    expect(result.isMatch).toBe(true);
  });
});
