export const inboundModule = {
  name: "inbound",
  layers: ["presentation", "application", "domain", "ports", "infrastructure", "contracts"] as const,
} as const;
