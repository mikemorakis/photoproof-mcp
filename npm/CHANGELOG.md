# Changelog

## 0.1.2 (2026-11-30)
- `photoproof setup` now writes MCP config for Windsurf (`~/.codeium/windsurf/mcp_config.json`, remote `serverUrl`) and Gemini CLI (`~/.gemini/settings.json`, remote `url` with `type: "http"` and OAuth). Existing servers are kept; a `.bak` backup is written first.


## 0.1.1 (2026-11-29)
- `photoproof health` works with the public `/api/health` response (`{ok, checked_at}`); it no longer exits with "Cannot convert undefined or null to object". `HealthResponse.checks` is now optional.

## 0.1.0 (2026-11-18)
- First release: `photoproof setup` (Cursor, Claude Desktop, VS Code, Claude Code), `plans`, `pages`, `search`, `health`, and a typed client for the public photoproof.io API.
