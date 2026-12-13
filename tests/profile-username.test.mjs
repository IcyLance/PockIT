import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import path from "node:path";
import { createServer } from "vite";

let server;
let updateProfileName;
let updateProfileEmail;
let deleteAccount;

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
          return "export const apiFetch = (...args) => globalThis.__profileTestFetch(...args); export const supabase = { auth: { getSession: () => globalThis.__profileTestGetSession(), updateUser: (...args) => globalThis.__profileTestUpdateUser(...args) } };";
        }
      },
    }],
  });
  ({ updateProfileName, updateProfileEmail, deleteAccount } = await server.ssrLoadModule(path.resolve("src", "hooks", "useProfile.ts")));
});

after(async () => {
  delete globalThis.__profileTestFetch;
  delete globalThis.__profileTestGetSession;
  delete globalThis.__profileTestUpdateUser;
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

test("email update uses the current user's session and returns the saved address", async () => {
  globalThis.__profileTestGetSession = async () => ({
    data: { session: { user: { id: "user-a" } } },
    error: null,
  });
  globalThis.__profileTestUpdateUser = async (attributes) => {
    assert.deepEqual(attributes, { email: "new@example.test" });
    return { data: { user: { id: "user-a", email: "new@example.test" } }, error: null };
  };
  assert.equal(await updateProfileEmail("user-a", " new@example.test "), "new@example.test");
});

test("email update rejects a different or missing initial session", async () => {
  let called = false;
  globalThis.__profileTestUpdateUser = async () => { called = true; };
  globalThis.__profileTestGetSession = async () => ({ data: { session: null }, error: null });
  await assert.rejects(updateProfileEmail("user-a", "new@example.test"), /sign in/i);
  globalThis.__profileTestGetSession = async () => ({ data: { session: { user: { id: "user-b" } } }, error: null });
  await assert.rejects(updateProfileEmail("user-a", "new@example.test"), /user changed/i);
  assert.equal(called, false);
});

test("email update reports errors or an unapplied change instead of claiming success", async () => {
  globalThis.__profileTestGetSession = async () => ({
    data: { session: { user: { id: "user-a" } } },
    error: null,
  });

  globalThis.__profileTestUpdateUser = async () => ({ data: { user: null }, error: new Error("Email already in use") });
  await assert.rejects(updateProfileEmail("user-a", "new@example.test"), /Email already in use/);
  globalThis.__profileTestUpdateUser = async () => ({
    data: { user: { id: "user-a", email: "old@example.test" } },
    error: null,
  });
  await assert.rejects(updateProfileEmail("user-a", "new@example.test"), /has not been applied/);
  globalThis.__profileTestUpdateUser = async () => ({
    data: { user: { id: "user-b", email: "new@example.test" } },
    error: null,
  });
  await assert.rejects(updateProfileEmail("user-a", "new@example.test"), /user changed/i);
});

test("account deletion sends a request for the expected session and requires the deletion response", async () => {
  globalThis.__profileTestFetch = async (url, options, userId) => {
    assert.equal(url, "/api/account");
    assert.equal(options.method, "DELETE");
    assert.equal(userId, "user-a");
    return new Response(null, { status: 204 });
  };
  await deleteAccount("user-a");
  globalThis.__profileTestFetch = async () => new Response("<html>Not an API response</html>", { status: 200 });
  await assert.rejects(deleteAccount("user-a"), /unable to delete/i);
  globalThis.__profileTestFetch = async () => new Response(null, { status: 401 });
  await assert.rejects(deleteAccount("user-a"), /sign in again/i);
  globalThis.__profileTestFetch = async () => new Response(null, { status: 500 });
  await assert.rejects(deleteAccount("user-a"), /unable to delete/i);
});
