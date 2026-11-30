export interface NewsArticle {
  title: string;
  description?: string | null;
  url?: string | null;
  urlToImage?: string | null;
  author?: string | null;
  publishedAt: string;
  source?: { name?: string | null; id?: string | null } | null;
}

export interface NewsPayload {
  status?: string;
  totalResults?: number;
  articles: NewsArticle[];
}

export interface ArchiveMonth {
  count: number;
  pages: number;
}

export interface ArchiveIndex {
  pageSize: number;
  feeds: Record<string, { months: Record<string, ArchiveMonth> }>;
}
