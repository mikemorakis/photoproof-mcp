import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { tmpdir, homedir, platform } from "node:os";
import { join } from "node:path";
import { windsurfConfigPath, windsurfDevinConfigPath, geminiConfigPath } from "../dist/config.js";

const cli = new URL("../dist/cli.js", import.meta.url).pathname;
const run = (args, env = {}) => execFileSync(process.execPath, [cli, ...args], { encoding: "utf8", env: { ...process.env, ...env } });

test("help and version", () => {
  const help = run(["--help"]);
  assert.match(help, /photoproof setup/);
  assert.match(help, /windsurf/);
  assert.match(help, /gemini/);
  assert.equal(run(["-v"]).trim(), "0.1.2");
});

test("setup --json prints configs for all clients", () => {
  const out = JSON.parse(run(["setup", "--json"]));
  assert.deepEqual(out.cursor.config, { mcpServers: { photoproof: { url: "https://photoproof.io/mcp" } } });
  assert.equal(out.vscode.config.servers.photoproof.type, "http");
  assert.match(out["claude-code"].command, /claude mcp add --transport http photoproof https:\/\/photoproof.io\/mcp/);
  assert.equal(out.windsurf.config.mcpServers.photoproof.serverUrl, "https://photoproof.io/mcp");
  assert.deepEqual(out.gemini.config.mcpServers.photoproof, { url: "https://photoproof.io/mcp", type: "http" });
  assert.match(out.gemini.command, /gemini mcp add --scope user --transport http photoproof https:\/\/photoproof.io\/mcp/);
});

test("setup cursor --write merges into an existing config and keeps a backup", () => {
  const home = mkdtempSync(join(tmpdir(), "pp-"));
  mkdirSync(join(home, ".cursor"));
  const file = join(home, ".cursor", "mcp.json");
  writeFileSync(file, JSON.stringify({ mcpServers: { other: { url: "https://example.com/mcp" } } }));
  run(["setup", "cursor", "--write"], { HOME: home, USERPROFILE: home });
  const data = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(data.mcpServers.other.url, "https://example.com/mcp");
  assert.equal(data.mcpServers.photoproof.url, "https://photoproof.io/mcp");
  assert.ok(existsSync(file + ".bak"));
});

test("setup windsurf --write merges, backs up, and is idempotent", () => {
  const home = mkdtempSync(join(tmpdir(), "pp-"));
  const dir = join(home, ".codeium", "windsurf");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "mcp_config.json");
  writeFileSync(file, JSON.stringify({ mcpServers: { other: { serverUrl: "https://example.com/mcp" } } }));
  const env = { HOME: home, USERPROFILE: home };
  run(["setup", "windsurf", "--write"], env);
  run(["setup", "windsurf", "--write"], env);
  const data = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(data.mcpServers.other.serverUrl, "https://example.com/mcp");
  assert.equal(data.mcpServers.photoproof.serverUrl, "https://photoproof.io/mcp");
  assert.equal(Object.keys(data.mcpServers).sort().join(","), "other,photoproof");
  assert.ok(existsSync(file + ".bak"));
  const printed = run(["setup", "windsurf", "--json"], env);
  assert.equal(JSON.parse(printed).windsurf.file, file);
});

test("setup gemini --write keeps other settings.json keys and servers", () => {
  const home = mkdtempSync(join(tmpdir(), "pp-"));
  const dir = join(home, ".gemini");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "settings.json");
  writeFileSync(file, JSON.stringify({
    theme: "Default",
    mcpServers: { other: { command: "npx", args: ["-y", "example"] } },
  }));
  run(["setup", "gemini", "--write"], { HOME: home, USERPROFILE: home });
  const data = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(data.theme, "Default");
  assert.deepEqual(data.mcpServers.other, { command: "npx", args: ["-y", "example"] });
  assert.deepEqual(data.mcpServers.photoproof, { url: "https://photoproof.io/mcp", type: "http" });
  assert.ok(existsSync(file + ".bak"));
  assert.equal(JSON.parse(readFileSync(file + ".bak", "utf8")).mcpServers.other.command, "npx");
});

test("unknown client is rejected", () => {
  try {
    run(["setup", "not-a-client"]);
    assert.fail("expected exit");
  } catch (e) {
    assert.equal(e.status, 2);
    assert.match(String(e.stderr), /windsurf, gemini/);
  }
});

test("config paths are under the home folder on this platform", () => {
  const home = homedir();
  assert.equal(windsurfConfigPath(), join(home, ".codeium", "windsurf", "mcp_config.json"));
  assert.equal(geminiConfigPath(), join(home, ".gemini", "settings.json"));
  const devin = windsurfDevinConfigPath();
  if (platform() === "win32") {
    assert.match(devin.replaceAll("\\", "/"), /devin\/mcp_config\.json$/);
  } else {
    assert.ok(devin.endsWith(join("devin", "mcp_config.json")));
  }
});

test("client builds query strings and throws typed errors", async () => {
  const { PhotoproofClient, PhotoproofApiError } = await import("../dist/index.js");
  const seen = [];
  const fake = async (url) => { seen.push(String(url)); return new Response(JSON.stringify({ error: "bad_request", message: "nope" }), { status: 400 }); };
  const c = new PhotoproofClient({ fetch: fake });
  await assert.rejects(c.search("x y", { limit: 2 }), (e) => e instanceof PhotoproofApiError && e.status === 400 && e.code === "bad_request");
  assert.equal(seen[0], "https://photoproof.io/api/v1/search?q=x+y&limit=2");
});
