export const schedulerJobs = [
  "outbox-relay-tick",
  "dead-letter-replay",
  "projection-rebuild",
  "cache-rebuild"
] as const;
