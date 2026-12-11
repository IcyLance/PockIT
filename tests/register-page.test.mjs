import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { createServer } from "vite";

let server;
let RegisterPage;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    plugins: [{
      name: "test-session",
      enforce: "pre",
      resolveId(source) {
        if (source.endsWith("/hooks/useSession")) return "\0test-session";
      },
      load(id) {
        if (id === "\0test-session") {
          return "export function useSession() { return { session: null, loading: false }; }";
        }
      },
    }],
  });
  ({ default: RegisterPage } = await server.ssrLoadModule(path.resolve("src", "pages", "RegisterPage.tsx")));
});

after(async () => {
  if (server) await server.close();
});

test("signup requests a username along with email and password", () => {
  const markup = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(RegisterPage)));
  assert.match(markup, /<label for="register-username">Username<\/label>/);
  assert.match(markup, /<input(?=[^>]*name="username")(?=[^>]*required)[^>]*>/);
  assert.match(markup, /<input(?=[^>]*name="email")(?=[^>]*required)[^>]*>/);
  assert.match(markup, /<input(?=[^>]*name="password")(?=[^>]*required)[^>]*>/);
});
