# Arquitectura

## Capas

- `apps/web` consume únicamente la API REST de `apps/api`
- `apps/api` concentra el dominio, los adaptadores y la persistencia
- `packages/api-contracts` y `packages/shared-types` eliminan duplicación entre frontend y backend

## Principios

- Arquitectura desacoplada por módulos de dominio
- Adaptadores de supermercados detrás de un contrato común
- Históricos modelados como snapshots por corrida
- UI y API preparadas para integraciones futuras
