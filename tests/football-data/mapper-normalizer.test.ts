import { describe, expect, it } from "vitest";
import {
  generateCanonicalSlug,
  normalizePositionCategory,
  normalizePreferredFoot,
  normalizeSpecificPosition,
  TransfermarktMapper,
} from "../../features/football-data";

describe("Transfermarkt Mapper & Normalization", () => {
  it("normalizes diverse position strings into canonical PositionCategory", () => {
    expect(normalizePositionCategory("Goalkeeper")).toBe("Goalkeeper");
    expect(normalizePositionCategory("Torwart")).toBe("Goalkeeper");
    expect(normalizePositionCategory("Defender - Centre-Back")).toBe("Defender");
    expect(normalizePositionCategory("Left-Back")).toBe("Defender");
    expect(normalizePositionCategory("Midfield - Defensive Midfield")).toBe("Midfielder");
    expect(normalizePositionCategory("Central Midfield")).toBe("Midfielder");
    expect(normalizePositionCategory("Attacking Midfield")).toBe("Midfielder");
    expect(normalizePositionCategory("Attack - Centre-Forward")).toBe("Forward");
    expect(normalizePositionCategory("Right Winger")).toBe("Forward");
    expect(normalizePositionCategory("Second Striker")).toBe("Forward");
  });

  it("normalizes specific position strings", () => {
    expect(normalizeSpecificPosition("Attack - Centre-Forward", "Centre-Forward")).toBe("Centre-Forward");
    expect(normalizeSpecificPosition("Torwart", "Torwart")).toBe("Goalkeeper");
    expect(normalizeSpecificPosition("Defender", "Centre-Back")).toBe("Centre-Back");
    expect(normalizeSpecificPosition("Midfield", "Attacking Midfield")).toBe("Attacking Midfield");
  });

  it("normalizes preferred foot", () => {
    expect(normalizePreferredFoot("left")).toBe("Left");
    expect(normalizePreferredFoot("Right")).toBe("Right");
    expect(normalizePreferredFoot("both")).toBe("Both");
    expect(normalizePreferredFoot(null)).toBe("Unknown");
  });

  it("generates URL-safe and canonical slugs", () => {
    expect(generateCanonicalSlug("Kylian Mbappé")).toBe("kylian-mbappe");
    expect(generateCanonicalSlug("Real Madrid C.F.")).toBe("real-madrid-cf");
    expect(generateCanonicalSlug("Arda Güler")).toBe("arda-guler");
    expect(generateCanonicalSlug("Bayern München")).toBe("bayern-munchen");
  });

  it("maps raw country, club, player, and transfer records cleanly", () => {
    const mapper = new TransfermarktMapper();

    const { country, externalIdentity: countryExt } = mapper.mapCountry({
      country_id: "turkey",
      name: "Türkiye",
      code: "TR",
      flag_emoji: "🇹🇷",
    });
    expect(country.id).toBe("turkiye");
    expect(country.name).toBe("Türkiye");
    expect(countryExt.externalId).toBe("turkey");

    const countryMap = new Map([["turkey", "turkiye"]]);
    const { club, externalIdentity: clubExt } = mapper.mapClub(
      {
        club_id: "fenerbahce",
        name: "Fenerbahçe SK",
        short_name: "Fenerbahçe",
        country_id: "turkey",
      },
      countryMap
    );
    expect(club.id).toBe("fenerbahce-sk");
    expect(club.countryId).toBe("turkiye");
    expect(clubExt.externalId).toBe("fenerbahce");

    const clubMap = new Map([["fenerbahce", "fenerbahce-sk"]]);
    const { player, externalIdentity: playerExt } = mapper.mapPlayer(
      {
        player_id: "861436",
        name: "Arda Güler",
        display_name: "Arda Güler",
        country_id: "turkey",
        date_of_birth: "2005-02-25",
        position: "Midfield - Attacking Midfield",
        current_club_id: "fenerbahce",
        foot: "left",
        trophies_won: ["TURKISH_CUP"],
      },
      countryMap,
      clubMap
    );

    expect(player.id).toBe("arda-guler");
    expect(player.slug).toBe("arda-guler");
    expect(player.positionCategory).toBe("Midfielder");
    expect(player.preferredFoot).toBe("Left");
    expect(player.currentClubId).toBe("fenerbahce-sk");
    expect(playerExt.externalId).toBe("861436");
  });
});
