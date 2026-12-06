import noMixedDialects from "./rules/no-mixed-dialects.js";
import type { ParsedToken } from "./types/index.js";

export const dialects = ["en-US", "en-GB", "en-CA", "en-AU"] as const;

export type Dialect = (typeof dialects)[number];

export const defaultDialect: Dialect = "en-US";

export const dialectNames: Record<Dialect, string> = {
  "en-US": "American English",
  "en-GB": "British English",
  "en-CA": "Canadian English",
  "en-AU": "Australian English",
};

export const dialectErrorCounts = (sentences: ParsedToken[][]) =>
  dialects.map((locale) => ({
    locale,
    errors: noMixedDialects(sentences, { locale }).length,
  }));

export const preferredDialect = (sentences: ParsedToken[][]): Dialect =>
  dialectErrorCounts(sentences).reduce((best, next) =>
    next.errors < best.errors ? next : best,
  ).locale;
