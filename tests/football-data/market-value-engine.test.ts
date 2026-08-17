import { describe, expect, it } from "vitest";
import { MarketValueEngine } from "../../features/football-data";
import type { Player, PlayerValuation } from "../../features/football-data";

describe("MarketValueEngine Domain Service", () => {
  const dummyPlayer: Player = {
    id: "kylian-mbappe",
    slug: "kylian-mbappe",
    fullName: "Kylian Mbappé Lottin",
    displayName: "Kylian Mbappé",
    nationalityId: "france",
    preferredFoot: "Right",
    positionCategory: "Forward",
    marketValueEur: 180_000_000,
    highestMarketValueEur: 200_000_000,
    isRetired: false,
    createdAt: new Date("2015-01-01"),
    updatedAt: new Date("2026-08-15"),
  };

  const dummyValuations: PlayerValuation[] = [
    {
      id: "v-1",
      playerId: "kylian-mbappe",
      valuationDate: new Date("2016-01-15"),
      marketValue: { amount: 50_000, currency: "EUR" },
      createdAt: new Date(),
    },
    {
      id: "v-2",
      playerId: "kylian-mbappe",
      valuationDate: new Date("2017-06-01"),
      marketValue: { amount: 35_000_000, currency: "EUR" },
      createdAt: new Date(),
    },
    {
      id: "v-3",
      playerId: "kylian-mbappe",
      valuationDate: new Date("2018-12-15"),
      marketValue: { amount: 200_000_000, currency: "EUR" },
      createdAt: new Date(),
    },
    {
      id: "v-4",
      playerId: "kylian-mbappe",
      valuationDate: new Date("2024-06-01"),
      marketValue: { amount: 180_000_000, currency: "EUR" },
      createdAt: new Date(),
    },
  ];

  it("summarizes historical market value timeline correctly", () => {
    const summary = MarketValueEngine.summarize(dummyPlayer, dummyValuations);

    expect(summary.playerId).toBe("kylian-mbappe");
    expect(summary.currentValue?.amount).toBe(180_000_000);
    expect(summary.highestValue?.amount).toBe(200_000_000);
    expect(summary.history).toHaveLength(4);
    expect(summary.history[0].formatted).toBe("€50K");
    expect(summary.history[2].formatted).toBe("€200M");
  });

  it("finds valuation at or near a target date accurately", () => {
    // Exactly on 2017-06-01
    const exact = MarketValueEngine.findValuationAtDate(dummyValuations, new Date("2017-06-01"));
    expect(exact?.marketValue.amount).toBe(35_000_000);

    // Mid 2017 -> should match 2017-06-01
    const mid2017 = MarketValueEngine.findValuationAtDate(dummyValuations, new Date("2017-09-01"));
    expect(mid2017?.marketValue.amount).toBe(35_000_000);

    // Before first valuation -> returns earliest
    const early = MarketValueEngine.findValuationAtDate(dummyValuations, new Date("2014-01-01"));
    expect(early?.marketValue.amount).toBe(50_000);
  });

  it("finds valuations around transfer events", () => {
    const transferDate = new Date("2018-07-01");
    const around = MarketValueEngine.findValuationsAroundTransfer(dummyValuations, transferDate);

    expect(around.beforeTransfer?.marketValue.amount).toBe(35_000_000);
    expect(around.afterTransfer?.marketValue.amount).toBe(200_000_000);
  });

  it("computes stats (min, max, average) over a date range", () => {
    const stats = MarketValueEngine.getStatsBetweenDates(
      dummyValuations,
      new Date("2016-01-01"),
      new Date("2018-01-01")
    );

    expect(stats.count).toBe(2);
    expect(stats.min?.amount).toBe(50_000);
    expect(stats.max?.amount).toBe(35_000_000);
    expect(stats.average?.amount).toBe(17_525_000);
  });
});
