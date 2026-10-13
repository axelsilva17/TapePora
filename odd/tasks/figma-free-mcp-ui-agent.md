# Feature: figma-free MCP + global UI designer agent

## Objective
Connect the read-only `figma-mcp-free` MCP server globally in OpenCode (so Figma reads stop consuming the Starter-plan quota of 6 official MCP read calls/month), and create a global `ui-designer` agent that loads the installed design skills and always reads designs through `figma-free`.

## Problem / Why
- Figma official remote MCP on Starter plan: up to 6 READ tool calls per month (verified: github.com/figma/mcp-server-guide). Write-to-canvas tools are exempt (free beta).
- User has no Figma Pro plan and needs unlimited design reads + keeps official MCP for writes.
- Repo: https://github.com/superdoccimo/figma-mcp-free (MIT, read-only, REST-with-PAT path + local plugin bridge path; we use the REST path).

## Scope (authorized)
- Clone repo to `C:\Users\Usuario\tools\figma-mcp-free`, install + build with pnpm.
- Add `figma-free` local MCP entry to global `C:\Users\Usuario\.config\opencode\opencode.json`.
- Create global agent `C:\Users\Usuario\.config\opencode\agent\ui-designer.md`.
- No changes to the TapePoraApp application code. No git commits in the project repo (all deliverables live outside it: global config + external clone).

## Constraints
- Official `figma` MCP stays enabled: allowed only for WRITE tools (and reads only with explicit user approval per occurrence).
- `figma-free` is the default/mandatory path for all design READS.
- PAT (FIGMA_TOKEN) must not be hard-coded into config; use `{env:FIGMA_TOKEN}` interpolation or the repo's protected `init` storage.
- opencode.json must remain schema-valid (validate before/after edit).
- Engram mirror must be kept in sync: topic `odd/figma-free-mcp-ui-agent/tasks`.

## Tasks
- [x] T1 — Verify prereqs: node v24.20.0 ✅, git 2.49 ✅, pnpm ❌ (install via corepack/npm during T2). No skill registry exists (` .atl/skill-registry.md` absent, Engram has none) — proceed without project standards.
- [x] T2 — (delegated) Clone OK at `C:\Users\Usuario\tools\figma-mcp-free` @ c4da3b5; pnpm 12.10.1 global (repo pins 9.15.9); `pnpm install --frozen-lockfile` pass (116 pkgs); `pnpm -r build` pass (6/7 projects; 7th is likely non-build root). stdio smoke pass: server `figma-mcp-free v0.1.0`, 14 tools. Token: env `FIGMA_TOKEN` (lazy — server starts without it) → fallback stored config `%APPDATA%\figma-mcp-free\config.json` via `init --token`. No Windows file-mode hardening on stored PAT (win32 skip).
- [x] T3 — Parent re-ran `node smoke-test.mjs`: initialize_success=true, same 14 tool names. ✅
- [x] T4 — `figma-free` entry added to global opencode.json (type local, node entry-point, no `environment` key — stored-config fallback avoids empty-env shadowing). `ConvertFrom-Json` parse OK, entry read back correct.
- [x] T5 — `ui-designer.md` created (mode: all, 11 design skills load-on-demand list, mandatory figma-free-read policy with official-read quarantine + write whitelist). Read back OK.
- [x] T6 — Mirror upserted, decision saved to Engram; deliver summary + PAT question + restart reminder.

## Verification evidence
- `node .\smoke-test.mjs` (parent spot-check): initialize_success true, tools = get_file, get_nodes, inspect_selection, get_components, list_frames, export_tokens, generate_code, get_plugin_bridge_status, list_current_selections, get_current_selection, inspect_current_selection, generate_current_selection, get_cache_stats, clear_cache.
- opencode.json: JSON_OK via ConvertFrom-Json; `mcp."figma-free"` read back as specified.
- ui-designer.md: 53 lines, frontmatter `mode: all` verified.
- No native review candidate: all deliverables live outside any git worktree (global config, global agent, external clone); TapePoraApp only gained this passive doc → structural readback is the complete check.
- PAT stored via `init --token` → `%APPDATA%\figma-mcp-free\config.json`; `config get token` = `(set)`. API probe of `/v1/me` returned 403 "Invalid scope ... requires current_user:read" — expected: token intentionally has only `file_content:read`, which is the correct scope for file reads. Token auth confirmed valid (scope complaint, not invalid-token error).
- E2E against user's real file (`YHlBiPu0KUtGYQcHQ9kD5Y/TapePoraApp`): `doctor` → "The file is accessible through the Figma REST API" PASS; `frames` returned live content (Acceso compartido, Identidad y perfiles, ...). All tasks complete; only user-side opencode restart remains (config not hot-reloaded).
- **Post-restart live test PASS**: MCP server process alive (PID 5592); `ui-designer` subagent read the full prototype using ONLY `figma-free_list_frames` / `get_file` (depth 1–2) / `get_nodes` — zero official read calls. Learned: `list_frames` is unbounded (31MB dump on this file) → efficiency rule added to `ui-designer.md`. Prototype itself: 14 frames, zero interactions (static screen deck, not wired), no components/styles (no design system).

## Route declaration
- T2: **delegated** (build/install/smoke = long output, exceeds inline evidence budget).
- T3/T4/T5/T6: **inline** (T4 mechanical single edit; T5 single non-trivial file already fully specified; no writer trigger: only 1 non-trivial file).

## Acceptance criteria
- `node packages/mcp-server/dist/index.js` responds to MCP `initialize`/`tools/list` without error.
- opencode.json parses as valid JSON and contains the `figma-free` entry.
- `ui-designer.md` exists in global agent dir with skills + MCP policy.
- User informed of PAT setup step and opencode restart requirement.

## Verification evidence
- (pending T2 worker report)

## Forecast
~150 authored lines (agent prompt ~130 + config ~8). Single work unit; delivery strategy not triggered (<400).
