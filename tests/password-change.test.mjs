import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import path from "node:path";
import { createServer } from "vite";

let server;
let validatePasswordChange;
let updatePassword;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    plugins: [{
      name: "test-password-auth",
      enforce: "pre",
      resolveId(source) {
        if (source.endsWith("/supabaseClient")) return "\0test-password-auth";
      },
      load(id) {
        if (id === "\0test-password-auth") {
          return "export const supabase = { auth: { getSession: () => globalThis.__passwordGetSession(), updateUser: (...args) => globalThis.__passwordUpdateUser(...args) } };";
        }
      },
    }],
  });
  ({ validatePasswordChange, updatePassword } = await server.ssrLoadModule(path.resolve("src", "hooks", "passwordChange.ts")));
});

after(async () => {
  delete globalThis.__passwordGetSession;
  delete globalThis.__passwordUpdateUser;
  if (server) await server.close();
});

test("password changes require a current password and matching new passwords of at least eight characters", () => {
  assert.match(validatePasswordChange("", "newpass123", "newpass123"), /current password/i);
  assert.match(validatePasswordChange("old", "short", "short"), /8 characters/i);
  assert.match(validatePasswordChange("old", "newpass123", "different"), /do not match/i);
  assert.equal(validatePasswordChange("old", "newpass123", "newpass123"), "");
});

test("password update sends both passwords for the signed-in user", async () => {
  globalThis.__passwordGetSession = async () => ({
    data: { session: { user: { id: "user-a" } } },
    error: null,
  });
  globalThis.__passwordUpdateUser = async (attributes) => {
    assert.deepEqual(attributes, { current_password: "old password", password: "new password" });
    return { data: { user: { id: "user-a" } }, error: null };
  };
  await updatePassword("user-a", "old password", "new password");
});

test("password update rejects missing or changed sessions before updating", async () => {
  let called = false;
  globalThis.__passwordUpdateUser = async () => { called = true; };
  globalThis.__passwordGetSession = async () => ({ data: { session: null }, error: null });
  await assert.rejects(updatePassword("user-a", "old", "new"), /sign in/i);
  globalThis.__passwordGetSession = async () => ({ data: { session: { user: { id: "user-b" } } }, error: null });
  await assert.rejects(updatePassword("user-a", "old", "new"), /user changed/i);
  assert.equal(called, false);
});

test("password update reports authentication errors and invalid responses", async () => {
  globalThis.__passwordGetSession = async () => ({
    data: { session: { user: { id: "user-a" } } },
    error: null,
  });
  globalThis.__passwordUpdateUser = async () => ({ data: { user: null }, error: new Error("Current password is incorrect") });
  await assert.rejects(updatePassword("user-a", "old", "new"), /current password is incorrect/i);
  globalThis.__passwordUpdateUser = async () => { throw new Error("Network unavailable"); };
  await assert.rejects(updatePassword("user-a", "old", "new"), /Network unavailable/);
  globalThis.__passwordUpdateUser = async () => ({ data: { user: { id: "user-b" } }, error: null });
  await assert.rejects(updatePassword("user-a", "old", "new"), /user changed/i);
});
