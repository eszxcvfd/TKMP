export const qualityControlModule = {
  name: "qc",
  layers: ["presentation", "application", "domain", "ports", "infrastructure", "contracts"] as const,
} as const;
