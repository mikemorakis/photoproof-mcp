# Changelog

## 0.1.1 (2026-11-29)
- `photoproof health` works with the public `/api/health` response (`{ok, checked_at}`); it no longer exits with "Cannot convert undefined or null to object". `HealthResponse.checks` is now optional.

## 0.1.0 (2026-11-18)
- First release: `photoproof setup` (Cursor, Claude Desktop, VS Code, Claude Code), `plans`, `pages`, `search`, `health`, and a typed client for the public photoproof.io API.
