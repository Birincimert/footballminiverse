/**
 * Market Value Engine Domain Service
 * Pure business logic for evaluating, summarizing, and querying player market values.
 * Following docs/handbook/09_FOOTBALL_DOMAIN.md
 */

import type { Player, PlayerValuation } from "../entities";
import type { CurrencyValue, MarketValuePoint, PlayerMarketValueSummary } from "../value-objects";

export interface ValuationRangeStats {
  min: CurrencyValue | null;
  max: CurrencyValue | null;
  average: CurrencyValue | null;
  count: number;
}

export interface ValuationAroundTransfer {
  beforeTransfer: PlayerValuation | null;
  afterTransfer: PlayerValuation | null;
}

export class MarketValueEngine {
  /**
   * Formats a EUR amount into human-readable representation (e.g. €180.00M, €500.00K).
   */
  public static formatEur(amount: number): string {
    if (amount >= 1_000_000) {
      const millions = amount / 1_000_000;
      return `€${millions.toFixed(millions % 1 === 0 ? 0 : 2)}M`;
    }
    if (amount >= 1_000) {
      const thousands = amount / 1_000;
      return `€${thousands.toFixed(thousands % 1 === 0 ? 0 : 2)}K`;
    }
    return `€${amount.toLocaleString()}`;
  }

  /**
   * Builds a normalized PlayerMarketValueSummary from a player and historical valuations.
   */
  public static summarize(player: Player, valuations: PlayerValuation[]): PlayerMarketValueSummary {
    const sorted = [...valuations].sort(
      (a, b) => new Date(a.valuationDate).getTime() - new Date(b.valuationDate).getTime()
    );

    const history: MarketValuePoint[] = sorted.map((v) => ({
      date: v.valuationDate,
      amount: v.marketValue.amount,
      currency: v.marketValue.currency || "EUR",
      formatted: this.formatEur(v.marketValue.amount),
    }));

    let highestValue: CurrencyValue | null = null;
    if (player.highestMarketValueEur != null) {
      highestValue = { amount: player.highestMarketValueEur, currency: "EUR" };
    } else if (sorted.length > 0) {
      const maxVal = Math.max(...sorted.map((s) => s.marketValue.amount));
      highestValue = { amount: maxVal, currency: "EUR" };
    }

    let currentValue: CurrencyValue | null = null;
    if (player.marketValueEur != null) {
      currentValue = { amount: player.marketValueEur, currency: "EUR" };
    } else if (sorted.length > 0) {
      currentValue = { ...sorted[sorted.length - 1].marketValue };
    }

    return {
      playerId: player.id,
      playerDisplayName: player.displayName || player.fullName,
      currentValue,
      highestValue,
      history,
    };
  }

  /**
   * Finds the closest valuation on or before a target date.
   * If target is before all valuations, returns the earliest known valuation.
   */
  public static findValuationAtDate(valuations: PlayerValuation[], targetDate: Date): PlayerValuation | null {
    if (valuations.length === 0) return null;

    const sorted = [...valuations].sort(
      (a, b) => new Date(a.valuationDate).getTime() - new Date(b.valuationDate).getTime()
    );

    const targetTime = targetDate.getTime();
    let candidate: PlayerValuation | null = null;

    for (const v of sorted) {
      const valTime = new Date(v.valuationDate).getTime();
      if (valTime <= targetTime) {
        candidate = v;
      } else {
        break;
      }
    }

    return candidate || sorted[0];
  }

  /**
   * Finds valuations immediately before and after a transfer event.
   */
  public static findValuationsAroundTransfer(
    valuations: PlayerValuation[],
    transferDate: Date
  ): ValuationAroundTransfer {
    if (valuations.length === 0) {
      return { beforeTransfer: null, afterTransfer: null };
    }

    const sorted = [...valuations].sort(
      (a, b) => new Date(a.valuationDate).getTime() - new Date(b.valuationDate).getTime()
    );

    const tTime = transferDate.getTime();
    let before: PlayerValuation | null = null;
    let after: PlayerValuation | null = null;

    for (const v of sorted) {
      const valTime = new Date(v.valuationDate).getTime();
      if (valTime <= tTime) {
        before = v;
      } else if (!after) {
        after = v;
        break;
      }
    }

    return { beforeTransfer: before, afterTransfer: after };
  }

  /**
   * Computes statistics (min, max, average) over a date range.
   */
  public static getStatsBetweenDates(
    valuations: PlayerValuation[],
    startDate: Date,
    endDate: Date
  ): ValuationRangeStats {
    const sTime = startDate.getTime();
    const eTime = endDate.getTime();

    const filtered = valuations.filter((v) => {
      const t = new Date(v.valuationDate).getTime();
      return t >= sTime && t <= eTime;
    });

    if (filtered.length === 0) {
      return { min: null, max: null, average: null, count: 0 };
    }

    let min = Infinity;
    let max = -Infinity;
    let sum = 0;

    for (const item of filtered) {
      const amt = item.marketValue.amount;
      if (amt < min) min = amt;
      if (amt > max) max = amt;
      sum += amt;
    }

    const avg = sum / filtered.length;

    return {
      min: { amount: min, currency: "EUR" },
      max: { amount: max, currency: "EUR" },
      average: { amount: Math.round(avg), currency: "EUR" },
      count: filtered.length,
    };
  }
}
