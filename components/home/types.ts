export interface GamePreview {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  status: "Available" | "Coming Soon";
  iconType: "grid" | "user" | "route" | "lineup" | "wordle" | "pack";
  badge?: string;
}
