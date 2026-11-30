import type { ArchiveMonth } from "../types/news";

export const FIRST_ARCHIVE_MONTH = "2023-10";

export const availableArchiveDates = (months: Record<string, ArchiveMonth> = {}) =>
  Object.entries(months)
    .filter(([date, details]) => date >= FIRST_ARCHIVE_MONTH && details?.count > 0 && details?.pages > 0)
    .map(([date]) => date)
    .sort()
    .reverse();
