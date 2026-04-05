# ADR 0001: Monorepo with DDD + Hexagonal + Event-Driven Boundaries

- Status: accepted
- Context: the system spans API, workers, projections, QR tracing, and audit consumers across multiple bounded contexts.
- Decision: use a TypeScript monorepo with runtime apps in `apps/` and reusable domain-focused packages in `packages/`.
- Consequences: package boundaries become the primary enforcement mechanism; outbox, inbox, and idempotency are modeled from the start.
