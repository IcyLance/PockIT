import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";

let server;
let AccountsPage;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    plugins: [{
      name: "test-accounts-page",
      enforce: "pre",
      resolveId(source) {
        if (source === "../ts/store") return "\0test-accounts-store";
        if (source === "../components/Modal") return "\0test-accounts-modal";
      },
      load(id) {
        if (id === "\0test-accounts-store") {
          return `export const useBudgetStore = selector => selector({
            accounts: [{ accountID: "one", name: "Checking", type: "cash", balance: 100 }],
            addAccount: () => {}, removeAccount: () => {}
          });`;
        }
        if (id === "\0test-accounts-modal") return "export default function Modal() { return null; }";
      },
    }],
  });
  ({ default: AccountsPage } = await server.ssrLoadModule(path.resolve("src", "pages", "AccountsPage.tsx")));
});

after(async () => {
  if (server) await server.close();
});

test("bank account deletion uses the accessible category delete icon", () => {
  const markup = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(AccountsPage)));
  assert.match(markup, /aria-label="Delete Checking"[^>]*class="budget-icon-button budget-icon-button-delete"/);
  assert.match(markup, /class="[^"]*\blucide-trash-2\b/);
  assert.match(markup, /View Transactions/);
});
