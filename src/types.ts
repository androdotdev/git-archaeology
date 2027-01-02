export interface Commit {
  oid: string;
  committedDate: string;
  messageHeadline: string;
  additions: number;
  deletions: number;
  author: { user: { login: string } | null } | null;
  parents: { totalCount: number };
}
export interface Finding {
  card: string;
  score: number;
  story: string;
  evidence: { title: string; date: string; url: string }[];
}
export interface Report {
  year?: 2026;
  repo: string;
  head: string;
  commits: number;
  scope: string;
  truncated: boolean;
  finds: Finding[];
  pack: string[];
  oddities?: string[];
  stars?: number;
}
export interface PopularReport extends Report {
  stars: number;
  language?: string | null;
}
export interface Book {
  repos: string[];
  cards: string[];
  answers: Record<string, boolean>;
  daily: { day: string; guesses: string[] } | null;
}
export type Progress = { book: Book; update: (next: Book) => void };
export interface MiningCanvas extends HTMLCanvasElement {
  scene?: Awaited<ReturnType<typeof import("./scene.ts").mount>>;
}
