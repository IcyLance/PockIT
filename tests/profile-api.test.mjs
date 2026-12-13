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

test("profile uses the saved profile name instead of the signup username", async () => {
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
    name: "Old Name",
    email: "person@example.test",
    profileError: null,
  });
});

test("profile reports a missing row even when signup metadata has a username", async () => {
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
    name: null,
    email: "person@example.test",
    profileError: "Profile not found.",
  });
});

test("profile returns a null name rather than falling back to signup metadata", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return url.pathname === "/auth/v1/user"
      ? Response.json({ id: "signed-in-user", email: "person@example.test", user_metadata: { username: "NewUser" } })
      : Response.json([{ name: null }]);
  };

  const response = await app.request("/api/profile", {
    headers: { Authorization: "Bearer token" },
  }, env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    name: null,
    email: "person@example.test",
    profileError: null,
  });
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

test("updating a username saves the trimmed name for the authenticated user", async () => {
  let savedName = "Old Name";
  globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname === "/auth/v1/user") {
      return Response.json({ id: "signed-in-user", email: "person@example.test", user_metadata: { username: "Old Name" } });
    }
    assert.equal(url.pathname, "/rest/v1/profiles");
    assert.equal(url.searchParams.get("user_id"), "eq.signed-in-user");
    if (init?.method === "PATCH") {
      assert.deepEqual(JSON.parse(init.body), { name: "New Name" });
      savedName = "New Name";
      return Response.json([{ user_id: "signed-in-user", name: savedName }]);
    }
    return Response.json([{ name: savedName }]);
  };
  const options = {
    method: "PATCH",
    headers: { Authorization: "Bearer token", "Content-Type": "application/json" },
    body: JSON.stringify({ name: " New Name " }),
  };
  const response = await app.request("/api/profile", options, env);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).name, "New Name");
  const reload = await app.request("/api/profile", { headers: { Authorization: "Bearer token" } }, env);
  assert.equal((await reload.json()).name, "New Name");
});

test("updating a username requires authentication and rejects a blank name", async () => {
  const options = {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "   " }),
  };
  assert.equal((await app.request("/api/profile", options, env)).status, 401);
  globalThis.fetch = async () => Response.json({ id: "signed-in-user" });
  const response = await app.request("/api/profile", {
    ...options,
    headers: { ...options.headers, Authorization: "Bearer token" },
  }, env);
  assert.equal(response.status, 400);
});

test("updating a username reports missing profiles and database failures", async () => {
  let failure = false;
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname === "/auth/v1/user") return Response.json({ id: "signed-in-user" });
    return failure
      ? Response.json({ message: "Database unavailable" }, { status: 500 })
      : Response.json([]);
  };
  const options = {
    method: "PATCH",
    headers: { Authorization: "Bearer token", "Content-Type": "application/json" },
    body: JSON.stringify({ name: "New Name" }),
  };
  assert.equal((await app.request("/api/profile", options, env)).status, 404);
  failure = true;
  assert.equal((await app.request("/api/profile", options, env)).status, 500);
});

test("account deletion requires authentication and targets only the authenticated user", async () => {
  const accountEnv = { ...env, SUPABASE_SECRET_KEY: "test-secret" };
  const signedInUserId = "e86afb69-7804-449b-befb-fb30a8da1807";
  const options = {
    method: "DELETE",
    headers: { Authorization: "Bearer user-token", "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "another-user" }),
  };
  assert.equal((await app.request("/api/account", { method: "DELETE" }, accountEnv)).status, 401);
  const adminRequests = [];
  globalThis.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname === "/auth/v1/user") return Response.json({ id: signedInUserId });
    adminRequests.push({ path: url.pathname, method: init?.method });
    assert.equal(new Headers(init.headers).get("apikey"), "test-secret");
    return Response.json({ id: signedInUserId });
  };
  const response = await app.request("/api/account?userId=another-user", options, accountEnv);
  assert.equal(response.status, 204);
  assert.deepEqual(adminRequests, [
    { path: `/auth/v1/admin/users/${signedInUserId}`, method: "GET" },
    { path: `/auth/v1/admin/users/${signedInUserId}`, method: "DELETE" },
  ]);
});

test("account deletion fails explicitly when the secret or admin deletion fails", async () => {
  const options = { method: "DELETE", headers: { Authorization: "Bearer token" } };
  let adminCalled = false;
  globalThis.fetch = async (input) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname === "/auth/v1/user") return Response.json({ id: "e86afb69-7804-449b-befb-fb30a8da1807" });
    adminCalled = true;
    return Response.json({ message: "Deletion failed" }, { status: 500 });
  };
  const notConfigured = await app.request("/api/account", options, env);
  assert.equal(notConfigured.status, 500);
  assert.equal(adminCalled, false);
  const failed = await app.request("/api/account", options, { ...env, SUPABASE_SECRET_KEY: "test-secret" });
  assert.equal(failed.status, 500);
  assert.equal(adminCalled, true);
  assert.deepEqual(await failed.json(), { error: "Unable to delete account. Please try again." });
});

test("the old profile-only deletion route is no longer available", async () => {
  globalThis.fetch = async () => Response.json({ id: "signed-in-user" });
  const response = await app.request("/api/profile", {
    method: "DELETE",
    headers: { Authorization: "Bearer token" },
  }, env);
  assert.equal(response.status, 404);
});
