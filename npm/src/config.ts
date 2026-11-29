import { homedir, platform } from "node:os";
import { join } from "node:path";

export const SERVER_NAME = "photoproof";
export const SERVER_URL = "https://photoproof.io/mcp";

export type McpClientName = "cursor" | "claude-desktop" | "vscode" | "claude-code" | "windsurf" | "gemini";

export interface ClientConfig {
  name: McpClientName;
  label: string;
  /** File the config goes in (absolute or relative to the current folder). Absent for CLI-only setups. */
  file?: string;
  /** Top-level key in that file holding the servers. */
  key?: "mcpServers" | "servers";
  /** The server entry to add under `key`. */
  entry?: Record<string, unknown>;
  /** Command alternative (e.g. Claude Code). */
  command?: string;
  notes: string[];
}

export function claudeDesktopConfigPath(): string {
  const home = homedir();
  switch (platform()) {
    case "darwin": return join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json");
    case "win32": return join(process.env.APPDATA ?? join(home, "AppData", "Roaming"), "Claude", "claude_desktop_config.json");
    default: return join(home, ".config", "Claude", "claude_desktop_config.json");
  }
}

/** Windsurf / Cascade editor discovery file (stable). Same relative path on macOS, Linux and Windows. */
export function windsurfConfigPath(): string {
  return join(homedir(), ".codeium", "windsurf", "mcp_config.json");
}

/**
 * Cascade's "Open MCP config" path in current Devin Desktop / Windsurf builds.
 * Documented at https://docs.devin.ai/windsurf/plugins/cascade/mcp — not written by default.
 */
export function windsurfDevinConfigPath(): string {
  const home = homedir();
  switch (platform()) {
    case "win32": return join(process.env.APPDATA ?? join(home, "AppData", "Roaming"), "devin", "mcp_config.json");
    default: return join(process.env.XDG_CONFIG_HOME ?? join(home, ".config"), "devin", "mcp_config.json");
  }
}

/** Gemini CLI user settings. Same relative path on macOS, Linux and Windows. */
export function geminiConfigPath(): string {
  return join(homedir(), ".gemini", "settings.json");
}

export function mcpConfigs(url: string = SERVER_URL): Record<McpClientName, ClientConfig> {
  return {
    cursor: {
      name: "cursor", label: "Cursor", file: join(homedir(), ".cursor", "mcp.json"), key: "mcpServers",
      entry: { url },
      notes: ["Open Cursor Settings → MCP, click Connect next to photoproof, sign in to photoproof.io and click Allow."],
    },
    "claude-desktop": {
      name: "claude-desktop", label: "Claude Desktop", file: claudeDesktopConfigPath(), key: "mcpServers",
      entry: { command: "npx", args: ["-y", "mcp-remote", url] },
      notes: [
        "Easiest: in Claude open Customize → Connectors → Add custom connector and paste " + url + " (no config file needed).",
        "The config file route uses the open-source mcp-remote bridge (needs Node.js). Restart Claude Desktop after writing it; a browser window opens for photoproof.io sign-in.",
      ],
    },
    vscode: {
      name: "vscode", label: "VS Code (this folder)", file: join(".vscode", "mcp.json"), key: "servers",
      entry: { type: "http", url },
      notes: ["Open the folder in VS Code, then start the photoproof server from .vscode/mcp.json and sign in when asked."],
    },
    "claude-code": {
      name: "claude-code", label: "Claude Code",
      command: `claude mcp add --transport http ${SERVER_NAME} ${url}`,
      notes: ["Run the command, then /mcp inside Claude Code to sign in."],
    },
    windsurf: {
      name: "windsurf", label: "Windsurf", file: windsurfConfigPath(), key: "mcpServers",
      // Official remote field is serverUrl (url is also accepted). OAuth is supported for Streamable HTTP.
      // https://docs.devin.ai/windsurf/plugins/cascade/mcp
      entry: { serverUrl: url },
      notes: [
        "Open Windsurf Settings → Cascade → MCP servers and refresh the list. When Windsurf asks, sign in to photoproof.io and click Allow.",
        "Newer Cascade builds may open " + windsurfDevinConfigPath() + " instead; the same serverUrl entry works there.",
      ],
    },
    gemini: {
      name: "gemini", label: "Gemini CLI", file: geminiConfigPath(), key: "mcpServers",
      // Official `gemini mcp add --transport http` writes url + type: "http". httpUrl still works but is deprecated.
      // OAuth is auto-discovered for remote HTTP; no oauth block needed.
      // https://geminicli.com/docs/tools/mcp-server/
      entry: { url, type: "http" },
      command: `gemini mcp add --scope user --transport http ${SERVER_NAME} ${url}`,
      notes: [
        "Start Gemini CLI and run /mcp auth photoproof. Sign in to photoproof.io in the browser and click Allow.",
        "You can also run the gemini mcp add command instead of writing the file.",
      ],
    },
  };
}
