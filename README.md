# Warehouse System

Greenfield monorepo scaffold for a warehouse platform using DDD + Hexagonal + Event-Driven boundaries.

## Structure

- `apps/` runtime entrypoints for web, API, workers, and scheduler
- `packages/` shared kernel, contracts, eventing, infrastructure seams, and bounded contexts
- `infra/` operational assets such as migrations, docker, and scripts
- `docs/` architecture notes, ADRs, and event catalog

## Workspace commands

- `pnpm install`
- `pnpm build`
- `pnpm typecheck`

## Architectural rules

1. Domain code stays framework-agnostic.
2. Application code depends on ports, not concrete adapters.
3. Integration events are versioned and transport-agnostic.
4. Publish through outbox; consume with idempotency.
5. Cross-module dependencies go through package boundaries.
