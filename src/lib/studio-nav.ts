/** Customer studio routes — mirrored from live https://hufanugc.com/studio HTML. */
export const STUDIO_CREATE = [
  { href: "/studio/motion", route: "motion", label: "Motion Control" },
  { href: "/studio/remix", route: "remix", label: "Remix" },
] as const;

export const STUDIO_LIBRARY = [
  { href: "/studio/generations", route: "generations", label: "Generations" },
  { href: "/studio/characters", route: "characters", label: "Characters" },
  { href: "/studio/assets", route: "assets", label: "Assets" },
] as const;

export const STUDIO_ACCOUNT = [
  { href: "/studio/connectors", route: "connectors", label: "AI Connectors" },
  { href: "/studio/usage", route: "usage", label: "Usage" },
  { href: "/studio/profile", route: "profile", label: "Profile" },
  { href: "/studio/profile?tab=settings", route: "settings", label: "Settings" },
] as const;
