import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

let server;
let BudgetTable;
let SelectionPopup;
let TransactionRow;
let SplitRow;

before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
    plugins: [{
      name: "test-modal",
      enforce: "pre",
      resolveId(source) {
        if (source === "./Modal") return "\0test-modal";
      },
      load(id) {
        if (id === "\0test-modal") return "export default function Modal() { return null; }";
      },
    }],
  });
  ({ default: BudgetTable } = await server.ssrLoadModule(path.resolve("src", "components", "BudgetTable.tsx")));
  ({ default: SelectionPopup } = await server.ssrLoadModule(path.resolve("src", "components", "SelectionPopup.tsx")));
  ({ default: TransactionRow } = await server.ssrLoadModule(path.resolve("src", "components", "TransactionRow.tsx")));
  ({ default: SplitRow } = await server.ssrLoadModule(path.resolve("src", "components", "SplitRow.tsx")));
});

after(async () => {
  if (server) await server.close();
});

test("selected transactions have an accessible delete button", () => {
  const markup = renderToStaticMarkup(createElement(SelectionPopup, {
    count: 2,
    onClose: () => {},
    onDelete: () => {},
  }));
  assert.match(markup, /aria-label="Delete selected transactions"/);
  assert.match(markup, />Delete<\/button>/);
});

test("regular and split transaction edit controls use the shared icon button", () => {
  const transaction = {
    transactionID: "one", accountID: "account", categoryID: "category", payee: "Shop",
    memo: "", amount: 10, transactionType: "+", date: new Date("2026-01-01"),
    locked: false, splitID: "split",
  };
  const row = renderToStaticMarkup(createElement(TransactionRow, {
    transaction, categoryName: "Food", selected: false, onToggle: () => {},
  }));
  const split = renderToStaticMarkup(createElement(SplitRow, {
    lines: [transaction], getCategoryName: () => "Food", selected: false, onToggle: () => {},
  }));
  assert.match(row, /aria-label="Edit transaction for Shop"[^>]*class="budget-icon-button"/);
  assert.match(split, /aria-label="Edit split transaction for Shop"[^>]*class="budget-icon-button"/);
  const locked = renderToStaticMarkup(createElement(TransactionRow, {
    transaction: { ...transaction, locked: true }, categoryName: "Food", selected: false, onToggle: () => {},
  }));
  assert.doesNotMatch(locked, /aria-label="Edit transaction/);
});

function renderTable(categories, folders, targets = [], spending = []) {
  return renderToStaticMarkup(createElement(BudgetTable, {
    categories,
    folders,
    spending,
    targets,
  }));
}

test("unfiled categories appear under No folder, separate from folder categories", () => {
  const markup = renderTable([
    { categoryID: "1", budgetID: "b", name: "Groceries" },
    { categoryID: "2", budgetID: "b", name: "Rent", folderID: "folder" },
    { categoryID: "3", budgetID: "b", name: "Other", folderID: "deleted-folder" },
  ], [{ folderID: "folder", budgetID: "b", name: "Home" }]);
  const sections = [...markup.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)].map((match) => match[1]);

  assert.equal(sections.length, 2);
  assert.match(sections[0], /Home/);
  assert.match(sections[0], /Rent/);
  assert.doesNotMatch(sections[0], /Groceries|Other/);
  assert.match(sections[1], /aria-expanded="true"[^>]*>[\s\S]*?No folder/);
  assert.match(sections[1], /Groceries/);
  assert.match(sections[1], /Other/);
  assert.doesNotMatch(sections[1], /Rent/);
  assert.doesNotMatch(sections[1], /Delete No folder|Edit No folder/);
});

test("No folder remains visible when every category has a folder", () => {
  const markup = renderTable(
    [{ categoryID: "1", budgetID: "b", name: "Rent", folderID: "folder" }],
    [{ folderID: "folder", budgetID: "b", name: "Home" }],
  );
  assert.match(markup, />No folder<\/button>/);
  assert.match(markup, /No categories without a folder/);
  assert.match(markup, /Rent/);
});

test("No folder remains visible when there are no categories or folders", () => {
  const markup = renderTable([], []);
  assert.match(markup, />No folder<\/button>/);
  assert.match(markup, /No categories without a folder/);
  assert.match(markup, /Folder \/ Category/);
});

test("folder and category actions occupy the same table column", () => {
  const markup = renderTable(
    [{ categoryID: "1", budgetID: "b", name: "Rent", folderID: "folder" }],
    [{ folderID: "folder", budgetID: "b", name: "Home" }],
  );
  const folderRow = markup.match(/<tr class="budget-folder-row">[\s\S]*?<\/tr>/)[0];
  const cells = [...folderRow.matchAll(/<td(?:\s[^>]*)?>[\s\S]*?<\/td>/g)];
  assert.equal(cells.length, 6);
  assert.match(cells[5][0], /class="budget-row-actions"[\s\S]*?Edit Home/);
  assert.match(markup, /<td><div class="budget-row-actions">[\s\S]*?Edit Rent/);
});

test("the budget table defines all six columns even without categories", () => {
  const markup = renderTable([], []);
  const columns = markup.match(/<colgroup>([\s\S]*?)<\/colgroup>/)[1];
  assert.equal((columns.match(/<col\b/g) ?? []).length, 6);
  assert.match(columns, /budget-column-name/);
  assert.match(columns, /budget-column-progress/);
  assert.match(columns, /budget-column-actions/);
});

test("folder totals combine assigned and spent amounts from their categories", () => {
  const markup = renderTable(
    [
      { categoryID: "1", budgetID: "b", name: "Rent", folderID: "folder" },
      { categoryID: "2", budgetID: "b", name: "Utilities", folderID: "folder" },
      { categoryID: "3", budgetID: "b", name: "Groceries" },
    ],
    [{ folderID: "folder", budgetID: "b", name: "Home" }],
    [
      { categoryID: "1", amount: 100 },
      { categoryID: "2", amount: 200 },
      { categoryID: "3", amount: 20 },
    ],
    [
      { categoryID: "1", amount: -90 },
      { categoryID: "2", amount: -60 },
      { categoryID: "3", amount: -25 },
    ],
  );
  const rows = [...markup.matchAll(/<tr class="budget-folder-row">[\s\S]*?<\/tr>/g)].map((match) => match[0]);
  assert.match(rows[0], /<td>\$300\.00<\/td><td>\$150\.00<\/td><td>\$150\.00<\/td>/);
  assert.match(rows[0], /aria-label="Home budget used"[\s\S]*?50%/);
  assert.match(rows[1], /<td>\$20\.00<\/td><td>\$25\.00<\/td><td class="budget-overspent">-\$5\.00<\/td>/);
  assert.match(rows[1], /aria-label="No folder budget used, over budget"/);
});

test("folder totals handle empty groups and cent-precision sums", () => {
  const markup = renderTable(
    [
      { categoryID: "1", budgetID: "b", name: "First", folderID: "folder" },
      { categoryID: "2", budgetID: "b", name: "Second", folderID: "folder" },
    ],
    [{ folderID: "folder", budgetID: "b", name: "Home" }],
    [{ categoryID: "1", amount: 0.1 }, { categoryID: "2", amount: 0.2 }],
    [{ categoryID: "1", amount: -0.3 }],
  );
  const rows = [...markup.matchAll(/<tr class="budget-folder-row">[\s\S]*?<\/tr>/g)].map((match) => match[0]);
  assert.match(rows[0], /<td>\$0\.30<\/td><td>\$0\.30<\/td><td>\$0\.00<\/td>/);
  assert.doesNotMatch(rows[0], /budget-progress-over|budget-overspent/);
  assert.match(rows[1], /<td>\$0\.00<\/td><td>\$0\.00<\/td><td>\$0\.00<\/td>/);
  assert.match(rows[1], /aria-label="No folder budget used"[\s\S]*?0%/);
});

test("only spending above an assigned amount is marked over budget", () => {
  const categories = ["Below", "Equal", "Over", "Zero", "No target"].map((name) => ({
    categoryID: name, budgetID: "b", name,
  }));
  const targets = [
    { categoryID: "Below", amount: 100 },
    { categoryID: "Equal", amount: 100 },
    { categoryID: "Over", amount: 100 },
    { categoryID: "Zero", amount: 0 },
  ];
  const spending = [
    { categoryID: "Below", amount: -99 },
    { categoryID: "Equal", amount: -100 },
    { categoryID: "Over", amount: -100.01 },
    { categoryID: "Zero", amount: -1 },
    { categoryID: "No target", amount: -1 },
  ];
  const markup = renderTable(categories, [], targets, spending);
  const rows = [...markup.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((match) => match[1]);
  const row = (name) => rows.find((item) => item.includes(`class="budget-category-name">${name}</th>`));

  assert.doesNotMatch(row("Below"), /budget-progress-over|budget-overspent/);
  assert.doesNotMatch(row("Equal"), /budget-progress-over|budget-overspent/);
  assert.match(row("Over"), /budget-progress-over/);
  assert.match(row("Over"), /budget-overspent/);
  assert.match(row("Over"), /over budget/);
  assert.match(row("Zero"), /budget-progress-over/);
  assert.match(row("Zero"), /Over budget/);
  assert.doesNotMatch(row("No target"), /budget-progress-over|budget-overspent/);
});
