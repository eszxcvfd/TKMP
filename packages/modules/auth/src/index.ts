export const authModule = {
  name: "auth",
  layers: ["presentation", "application", "domain", "ports", "infrastructure", "contracts"] as const,
} as const;
