/**
 * Transfermarkt / Kaggle Dataset Raw Schemas (Zod)
 * Validates untrusted external provider data at runtime.
 * Following docs/handbook/03_TECH_STACK.md #9 and 10_DATA_PROVIDER_ARCHITECTURE.md #33
 */

import { z } from "zod";

export const RawCountrySchema = z.object({
  country_id: z.union([z.string(), z.number()]).transform((val) => String(val)),
  name: z.string().min(1, "Country name is required"),
  code: z.string().min(2).max(4).optional().nullable(),
  flag_url: z.string().url().optional().nullable(),
  flag_emoji: z.string().optional().nullable(),
});

export type RawCountryRecord = z.input<typeof RawCountrySchema>;

export const RawClubSchema = z.object({
  club_id: z.union([z.string(), z.number()]).transform((val) => String(val)),
  name: z.string().min(1, "Club name is required"),
  short_name: z.string().optional().nullable(),
  country_id: z.union([z.string(), z.number()]).transform((val) => String(val)),
  country_name: z.string().optional().nullable(),
  logo_url: z.string().optional().nullable(),
  founded_year: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).optional().nullable(),
  stadium: z.string().optional().nullable(),
  primary_color: z.string().optional().nullable(),
});

export type RawClubRecord = z.input<typeof RawClubSchema>;

export const RawPlayerSchema = z.object({
  player_id: z.union([z.string(), z.number()]).transform((val) => String(val)),
  first_name: z.string().optional().nullable(),
  last_name: z.string().optional().nullable(),
  name: z.string().min(1, "Player name is required"),
  display_name: z.string().optional().nullable(),
  known_as: z.string().optional().nullable(),
  date_of_birth: z.string().optional().nullable(), // ISO YYYY-MM-DD or parseable string
  country_of_citizenship: z.string().optional().nullable(),
  country_id: z.union([z.string(), z.number()]).transform((val) => String(val)).optional().nullable(),
  height_in_cm: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).optional().nullable(),
  foot: z.string().optional().nullable(), // "left", "right", "both", etc.
  position: z.string().min(1, "Position is required"), // e.g. "Attack - Centre-Forward", "Midfield - Central Midfield"
  sub_position: z.string().optional().nullable(),
  image_url: z.string().optional().nullable(),
  current_club_id: z.union([z.string(), z.number()]).transform((val) => String(val)).optional().nullable(),
  is_retired: z.boolean().optional().default(false),
  trophies_won: z.array(z.string()).optional().default([]),
});

export type RawPlayerRecord = z.input<typeof RawPlayerSchema>;

export const RawPlayerClubSchema = z.object({
  player_id: z.union([z.string(), z.number()]).transform((val) => String(val)),
  club_id: z.union([z.string(), z.number()]).transform((val) => String(val)),
  start_date: z.string().optional().nullable(),
  end_date: z.string().optional().nullable(),
  start_year: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]),
  end_year: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).optional().nullable(),
  shirt_number: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).optional().nullable(),
  is_current: z.boolean().optional().default(false),
});

export type RawPlayerClubRecord = z.input<typeof RawPlayerClubSchema>;

export const RawTransferSchema = z.object({
  transfer_id: z.union([z.string(), z.number()]).transform((val) => String(val)).optional(),
  player_id: z.union([z.string(), z.number()]).transform((val) => String(val)),
  from_club_id: z.union([z.string(), z.number()]).transform((val) => String(val)).optional().nullable(),
  to_club_id: z.union([z.string(), z.number()]).transform((val) => String(val)),
  transfer_date: z.string().optional().nullable(),
  transfer_season: z.string().optional().nullable(), // e.g. "23/24"
  transfer_year: z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]).optional().nullable(),
  fee_amount: z.union([z.number(), z.string().transform((v) => (v ? Number(v) : null))]).optional().nullable(),
  fee_currency: z.string().optional().default("EUR"),
  is_loan: z.boolean().optional().default(false),
  is_free: z.boolean().optional().default(false),
});

export type RawTransferRecord = z.input<typeof RawTransferSchema>;

export const RawDatasetPackageSchema = z.object({
  manifest: z.object({
    release_version: z.string().min(1),
    data_date: z.string().min(1),
    source_provider: z.string().default("transfermarkt"),
    source_version: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
  }),
  countries: z.array(RawCountrySchema),
  clubs: z.array(RawClubSchema),
  players: z.array(RawPlayerSchema),
  player_clubs: z.array(RawPlayerClubSchema).optional().default([]),
  transfers: z.array(RawTransferSchema).optional().default([]),
});

export type RawDatasetPackage = z.infer<typeof RawDatasetPackageSchema>;
