import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import path from "node:path";
import { createServer } from "vite";

const originalFetch = globalThis.fetch;
const env = { SUPABASE_URL: "https://example.test", SUPABASE_PUBLISHABLE_KEY: "test-key" };
let server;
let app;

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom" });
  ({ default: app } = await server.ssrLoadModule(path.resolve("worker", "index.ts")));
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

after(async () => {
  if (server) await server.close();
});

test("profile requires authentication", async () => {
  const response = await app.request("/api/profile", {}, env);
  assert.equal(response.status, 401);
});

test("profile returns the authenticated user's email and profile name", async () => {
  let queriedUserId;
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname === "/auth/v1/user") {
      return Response.json({ id: "signed-in-user", email: "person@example.test" });
    }
    assert.equal(url.pathname, "/rest/v1/profiles");
    queriedUserId = url.searchParams.get("user_id");
    return Response.json([{ name: "Example Name" }]);
  };

  const response = await app.request("/api/profile?user_id=another-user", {
    headers: { Authorization: "Bearer token" },
  }, env);
  assert.equal(response.status, 200);
  assert.equal(queriedUserId, "eq.signed-in-user");
  assert.deepEqual(await response.json(), {
    name: "Example Name",
    email: "person@example.test",
    profileError: null,
  });
});

test("profile displays the signup username in preference to the existing profile name", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return url.pathname === "/auth/v1/user"
      ? Response.json({ id: "signed-in-user", email: "person@example.test", user_metadata: { username: " NewUser " } })
      : Response.json([{ name: "Old Name" }]);
  };

  const response = await app.request("/api/profile", {
    headers: { Authorization: "Bearer token" },
  }, env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    name: "NewUser",
    email: "person@example.test",
    profileError: null,
  });
});

test("profile displays the signup username even if the profile row is missing", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return url.pathname === "/auth/v1/user"
      ? Response.json({ id: "signed-in-user", email: "person@example.test", user_metadata: { username: "NewUser" } })
      : Response.json([]);
  };

  const response = await app.request("/api/profile", {
    headers: { Authorization: "Bearer token" },
  }, env);
  assert.deepEqual(await response.json(), {
    name: "NewUser",
    email: "person@example.test",
    profileError: "Profile not found.",
  });
});

test("profile falls back to the existing name for an empty username", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return url.pathname === "/auth/v1/user"
      ? Response.json({ id: "signed-in-user", email: "person@example.test", user_metadata: { username: "   " } })
      : Response.json([{ name: "Existing Name" }]);
  };

  const response = await app.request("/api/profile", {
    headers: { Authorization: "Bearer token" },
  }, env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).name, "Existing Name");
});

test("profile reports a missing profile without losing the account email", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return url.pathname === "/auth/v1/user"
      ? Response.json({ id: "signed-in-user", email: "person@example.test" })
      : Response.json([]);
  };

  const response = await app.request("/api/profile", {
    headers: { Authorization: "Bearer token" },
  }, env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    name: null,
    email: "person@example.test",
    profileError: "Profile not found.",
  });
});

test("profile reports a database failure", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return url.pathname === "/auth/v1/user"
      ? Response.json({ id: "signed-in-user", email: "person@example.test" })
      : Response.json({ message: "Database unavailable" }, { status: 500 });
  };

  const response = await app.request("/api/profile", {
    headers: { Authorization: "Bearer token" },
  }, env);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: "Failed to load profile" });
});
