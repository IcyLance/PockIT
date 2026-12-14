import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { createServer } from "vite";

let server;
let store;
let Layout;
let subscribeToBudgetSession;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    plugins: [{
      name: "test-auth-budget",
      enforce: "pre",
      resolveId(source, importer) {
        if (source.endsWith("/lib/supabaseClient")) return "\0test-budget-api";
        if (source.endsWith("/hooks/useSession")) return "\0test-budget-session";
        if (source === "./ts/store" && (importer?.endsWith("Layout.tsx") || importer?.endsWith("Sidebar.tsx"))) {
          return "\0test-layout-store";
        }
      },
      load(id) {
        if (id === "\0test-budget-api") {
          return "export const apiFetch = (...args) => globalThis.__budgetTestFetch(...args); export const supabase = { auth: { onAuthStateChange: (callback) => globalThis.__budgetTestSubscribe(callback) } };";
        }
        if (id === "\0test-budget-session") {
          return "export const useSession = () => globalThis.__budgetTestSession;";
        }
        if (id === "\0test-layout-store") {
          return "export const useBudgetStore = (selector) => selector(globalThis.__budgetTestStore.getState());";
        }
      },
    }],
  });
  ({ useBudgetStore: store, subscribeToBudgetSession } = await server.ssrLoadModule(path.resolve("src", "ts", "store.ts")));
  globalThis.__budgetTestStore = store;
  ({ default: Layout } = await server.ssrLoadModule(path.resolve("src", "Layout.tsx")));
});

beforeEach(() => {
  store.getState().setUser(null);
  globalThis.__budgetTestFetch = () => { throw new Error("Unexpected request"); };
});

after(async () => {
  delete globalThis.__budgetTestFetch;
  delete globalThis.__budgetTestSession;
  delete globalThis.__budgetTestSubscribe;
  delete globalThis.__budgetTestStore;
  if (server) await server.close();
});

function dataFor(user) {
  return {
    budgetID: `budget-${user}`,
    accounts: [{ id: `account-${user}`, budget_id: `budget-${user}`, name: `Account ${user}` }],
    categories: [{ id: `category-${user}`, name: `Category ${user}` }],
    folders: [{ id: `folder-${user}`, name: `Folder ${user}` }],
    categoryTargets: [{ category_id: `category-${user}`, allocated_amount: 10 }],
    categorySpending: [{ category_id: `category-${user}`, spent: 5 }],
    transactions: [{ id: `transaction-${user}`, date: "2025-01-01" }],
  };
}

function response(data, status = 200) {
  return new Response(JSON.stringify(data), { status });
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function waitForReady(userId) {
  return new Promise((resolve) => {
    const unsubscribe = store.subscribe((state) => {
      if (state.userId === userId && state.loadStatus === "ready") {
        unsubscribe();
        resolve();
      }
    });
  });
}

test("auth events load the session owner, ignore token refreshes and clear immediately on sign-out", { timeout: 5000 }, async () => {
  let onAuthChange;
  let unsubscribed = false;
  let calls = 0;
  globalThis.__budgetTestSubscribe = (callback) => {
    onAuthChange = callback;
    return { data: { subscription: { unsubscribe: () => { unsubscribed = true; } } } };
  };
  globalThis.__budgetTestFetch = async (_url, _options, userId) => {
    calls++;
    return response(dataFor(userId));
  };
  const unsubscribe = subscribeToBudgetSession();
  const firstLoad = waitForReady("A");
  onAuthChange("INITIAL_SESSION", { user: { id: "A" } });
  assert.equal(calls, 0);
  await firstLoad;
  assert.equal(store.getState().accounts[0].name, "Account A");
  onAuthChange("TOKEN_REFRESHED", { user: { id: "A" } });
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(calls, 1);
  const secondLoad = waitForReady("B");
  onAuthChange("SIGNED_IN", { user: { id: "B" } });
  assert.deepEqual(store.getState().accounts, []);
  await secondLoad;
  assert.equal(store.getState().accounts[0].name, "Account B");
  onAuthChange("SIGNED_OUT", null);
  assert.deepEqual(store.getState().accounts, []);
  unsubscribe();
  assert.equal(unsubscribed, true);
});

test("sign-out clears every user's budget field and the next user loads their own data", async () => {
  globalThis.__budgetTestFetch = async (_url, _options, userId) => response(dataFor(userId));
  store.getState().setUser("A");
  await store.getState().loadUserData();
  assert.equal(store.getState().accounts[0].name, "Account A");

  store.getState().setUser("A"); // A token refresh must not clear or reload data.
  assert.equal(store.getState().loadStatus, "ready");
  assert.equal(store.getState().accounts[0].name, "Account A");

  store.getState().setUser(null);
  const cleared = store.getState();
  assert.equal(cleared.budgetID, "");
  for (const field of ["accounts", "transactions", "categories", "categorySpending", "categoryTargets", "folders"]) {
    assert.deepEqual(cleared[field], []);
  }
  store.getState().setUser("B");
  await store.getState().loadUserData();
  assert.equal(store.getState().budgetID, "budget-B");
  assert.equal(store.getState().accounts[0].name, "Account B");
});

test("a failed new-user load exposes an error and can be retried without retaining the old data", async () => {
  globalThis.__budgetTestFetch = async (_url, _options, userId) => response(dataFor(userId));
  store.getState().setUser("A");
  await store.getState().loadUserData();
  store.getState().setUser("B");
  globalThis.__budgetTestFetch = async () => response({ error: "failed" }, 500);
  await store.getState().loadUserData();
  assert.equal(store.getState().loadStatus, "error");
  assert.deepEqual(store.getState().accounts, []);

  globalThis.__budgetTestFetch = async (_url, _options, userId) => response(dataFor(userId));
  await store.getState().loadUserData();
  assert.equal(store.getState().loadStatus, "ready");
  assert.equal(store.getState().accounts[0].name, "Account B");
});

test("a late load from an earlier session cannot overwrite a later session, even for the same user", async () => {
  const pending = deferred();
  globalThis.__budgetTestFetch = () => pending.promise;
  store.getState().setUser("A");
  const oldLoad = store.getState().loadUserData();
  store.getState().setUser(null);
  store.getState().setUser("A");
  globalThis.__budgetTestFetch = async () => response(dataFor("new A"));
  await store.getState().loadUserData();
  pending.resolve(response(dataFor("old A")));
  await oldLoad;
  assert.equal(store.getState().accounts[0].name, "Account new A");
});

test("late mutations cannot alter the next user's data, even when they fail", async () => {
  globalThis.__budgetTestFetch = async (_url, _options, userId) => response(dataFor(userId));
  store.getState().setUser("A");
  await store.getState().loadUserData();
  const accountRequest = deferred();
  const replaceRequest = deferred();
  globalThis.__budgetTestFetch = (url) => url.endsWith("/replace") ? replaceRequest.promise : accountRequest.promise;
  const add = store.getState().addAccount({ name: "Late", type: "cash", balance: 0 });
  const replace = store.getState().replaceTransactions(["transaction-A"], []);
  store.getState().setUser("B");
  globalThis.__budgetTestFetch = async (_url, _options, userId) => response(dataFor(userId));
  await store.getState().loadUserData();
  accountRequest.resolve(response({ id: "late", name: "Late" }));
  replaceRequest.resolve(response({ error: "failed" }, 500));
  await assert.rejects(add, /authenticated user changed/);
  // replaceTransactions rejects on failure so the caller can report it; it must not touch the next user's data either way.
  await assert.rejects(replace, /failed/);
  assert.deepEqual(store.getState().accounts.map((account) => account.name), ["Account B"]);
  assert.deepEqual(store.getState().transactions.map((transaction) => transaction.transactionID), ["transaction-B"]);
});

test("protected content is hidden while the session and budget owner differ", async () => {
  globalThis.__budgetTestFetch = async (_url, _options, userId) => response(dataFor(userId));
  store.getState().setUser("A");
  await store.getState().loadUserData();
  globalThis.__budgetTestSession = { session: { user: { id: "B" } }, loading: false, signedOut: false };
  const markup = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ["/dashboard"] },
    createElement(Routes, null,
      createElement(Route, { element: createElement(Layout) },
        createElement(Route, { path: "/dashboard", element: createElement("p", null, "Protected content") })))));
  assert.match(markup, /Loading your budget/);
  assert.match(markup, /role="status"/);
  assert.match(markup, /Getting your accounts and categories ready/);
  assert.doesNotMatch(markup, /Account A|Protected content/);
});

test("a budget load error is visible without blocking other protected pages", async () => {
  store.getState().setUser("B");
  store.setState({ loadStatus: "error" });
  globalThis.__budgetTestSession = { session: { user: { id: "B" } }, loading: false, signedOut: false };
  const markup = renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: ["/profile"] },
    createElement(Routes, null,
      createElement(Route, { element: createElement(Layout) },
        createElement(Route, { path: "/profile", element: createElement("p", null, "Profile content") })))));
  assert.match(markup, /Could not load your budget/);
  assert.match(markup, /Try again/);
  assert.match(markup, /Profile content/);
});

test("authenticated requests reject a different user before sending", async () => {
  const { supabase, apiFetch } = await server.ssrLoadModule(path.resolve("src", "lib", "supabaseClient.ts"));
  const originalGetSession = supabase.auth.getSession;
  const originalFetch = globalThis.fetch;
  let sent = false;
  try {
    supabase.auth.getSession = async () => ({ data: { session: { user: { id: "B" }, access_token: "token-B" } }, error: null });
    globalThis.fetch = async (_url, options) => {
      sent = true;
      assert.equal(options.headers.Authorization, "Bearer token-B");
      return response({});
    };
    await assert.rejects(apiFetch("/api/test", {}, "A"), /authenticated user changed/);
    assert.equal(sent, false);
    await apiFetch("/api/test", {}, "B");
    assert.equal(sent, true);
  } finally {
    supabase.auth.getSession = originalGetSession;
    globalThis.fetch = originalFetch;
  }
});
