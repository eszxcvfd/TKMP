export const inventoryModule = {
  name: "inventory",
  layers: ["presentation", "application", "domain", "ports", "infrastructure", "contracts"] as const,
} as const;
