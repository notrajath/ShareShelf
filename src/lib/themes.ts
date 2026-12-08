export type ThemeId =
  | "berry"
  | "blue"
  | "red"
  | "chocolate"
  | "cyber"
  | "quantum";

export type ThemeOption = {
  id: ThemeId;
  name: string;
  tagline: string;
  previewGradient: string;
  badge?: string;
};

export const THEME_STORAGE_KEY = "shareshelf-theme";
export const DEFAULT_THEME: ThemeId = "berry";

export const THEMES: ThemeOption[] = [
  {
    id: "berry",
    name: "Berry Sunset",
    tagline: "Signature purple & coral",
    previewGradient: "linear-gradient(135deg, #6D55A1, #AF68A2, #F3A09A)",
    badge: "Default",
  },
  {
    id: "blue",
    name: "Ocean Cobalt",
    tagline: "Deep navy to sky blue",
    previewGradient: "linear-gradient(135deg, #1E3A8A, #2563EB, #38BDF8)",
  },
  {
    id: "red",
    name: "Crimson Ember",
    tagline: "Ruby red & warm rose",
    previewGradient: "linear-gradient(135deg, #7F1D1D, #DC2626, #FB7185)",
  },
  {
    id: "chocolate",
    name: "Mocha Espresso",
    tagline: "Rich cocoa & caramel",
    previewGradient: "linear-gradient(135deg, #3E2723, #6D4C41, #D7A86E)",
  },
  {
    id: "cyber",
    name: "Cyber Neon",
    tagline: "Dark midnight & electric cyan",
    previewGradient: "linear-gradient(135deg, #0F172A, #4F46E5, #06B6D4)",
    badge: "Techy Dark",
  },
  {
    id: "quantum",
    name: "Quantum Teal",
    tagline: "Futuristic slate & emerald",
    previewGradient: "linear-gradient(135deg, #0F172A, #0D9488, #34D399)",
    badge: "Techy",
  },
];

export function isValidThemeId(value: string | null | undefined): value is ThemeId {
  return THEMES.some((theme) => theme.id === value);
}
