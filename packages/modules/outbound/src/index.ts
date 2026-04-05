export const outboundModule = {
  name: "outbound",
  layers: ["presentation", "application", "domain", "ports", "infrastructure", "contracts"] as const,
} as const;
