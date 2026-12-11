import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import path from "node:path";
import { createServer } from "vite";

let server;
let updateProfileName;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    plugins: [{
      name: "test-profile-fetch",
      enforce: "pre",
      resolveId(source) {
        if (source.endsWith("/lib/supabaseClient")) return "\0test-profile-fetch";
      },
      load(id) {
        if (id === "\0test-profile-fetch") {
          return "export const apiFetch = (...args) => globalThis.__profileTestFetch(...args); export const supabase = {};";
        }
      },
    }],
  });
  ({ updateProfileName } = await server.ssrLoadModule(path.resolve("src", "hooks", "useProfile.ts")));
});

after(async () => {
  delete globalThis.__profileTestFetch;
  if (server) await server.close();
});

test("username update sends the trimmed name for the expected user and returns the saved name", async () => {
  globalThis.__profileTestFetch = async (url, options, userId) => {
    assert.equal(url, "/api/profile");
    assert.equal(options.method, "PATCH");
    assert.equal(options.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(options.body), { name: "New Name" });
    assert.equal(userId, "user-a");
    return Response.json({ user_id: "user-a", name: "New Name" });
  };
  assert.equal(await updateProfileName("user-a", " New Name "), "New Name");
});

test("username update reports failed or invalid responses without claiming success", async () => {
  globalThis.__profileTestFetch = async () => Response.json({ error: "Profile not found" }, { status: 404 });
  await assert.rejects(updateProfileName("user-a", "New Name"), /profile was not found/i);
  globalThis.__profileTestFetch = async () => Response.json({ error: "Database unavailable" }, { status: 500 });
  await assert.rejects(updateProfileName("user-a", "New Name"), /HTTP 500/);
  globalThis.__profileTestFetch = async () => Response.json({ user_id: "user-b", name: "New Name" });
  await assert.rejects(updateProfileName("user-a", "New Name"), /response was invalid/i);
  globalThis.__profileTestFetch = async () => { throw new Error("Network unavailable"); };
  await assert.rejects(updateProfileName("user-a", "New Name"), /Network unavailable/);
});
