import { useMemo, useState } from "react";
import { formatMoney } from "../lib/format";
import type { Category, CategoryTarget, Folder } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import Modal from "./Modal";
import EditButton from "./EditButton";
import DeleteButton from "./DeleteButton";
import CategoryForm from "./CategoryForm";

const COLUMN_COUNT = 6;

type CategoryRowData = Category & { target?: number; spent: number };

type BudgetTableProps = {
  categories: Category[];
  targets: CategoryTarget[];
  folders: Folder[];
};

// ---- pure helper: easy to test, keeps the component readable ----
function buildBudgetRows(
  categories: Category[],
  targets: CategoryTarget[],
  folders: Folder[],
) {
  const targetByCategory = new Map(
    targets.map((t) => [t.categoryID, t.amount]),
  );

  const rows: CategoryRowData[] = categories.map((c) => ({
    ...c,
    target: targetByCategory.get(c.id),
    spent: 10, // TODO: real spent amount
  }));

  const folderIDs = new Set(folders.map((f) => f.id));

  const grouped = folders.map((folder) => ({
    folder,
    rows: rows.filter((r) => r.folderID === folder.id),
  }));

  const uncategorized = rows.filter(
    (r) => !r.folderID || !folderIDs.has(r.folderID),
  );

  return { grouped, uncategorized };
}

// ---- row: presentational, no store access ----
type CategoryRowProps = {
  row: CategoryRowData;
  onEdit: (row: CategoryRowData) => void;
  onDelete: (categoryID: string) => void;
};

function CategoryRow({ row, onEdit, onDelete }: CategoryRowProps) {
  const percentage = row.target
    ? Math.round((row.spent / row.target) * 100)
    : 0;

  return (
    <tr>
      <th scope="row">{row.name}</th>
      <td>{row.target ? formatMoney(row.target) : "-"}</td>
      <td>{formatMoney(row.spent)}</td>
      <td>{row.target ? formatMoney(row.target - row.spent) : "-"}</td>
      <td>
        {row.target ? (
          <div className="budget-progress">
            <progress
              max={100}
              value={Math.min(percentage, 100)}
              aria-label={`${row.name} budget used`}
            />
            <span>{percentage}%</span>
          </div>
        ) : (
          "-"
        )}
      </td>
      <td className="text-right">
        <EditButton onEdit={() => onEdit(row)} />
        <DeleteButton onDelete={() => onDelete(row.id)} />
      </td>
    </tr>
  );
}

// ---- table ----
function BudgetTable({ categories, targets, folders }: BudgetTableProps) {
  const deleteCategory = useBudgetStore((s) => s.deleteCategory);

  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [editingCategory, setEditingCategory] =
    useState<CategoryRowData | null>(null);

  const { grouped, uncategorized } = useMemo(
    () => buildBudgetRows(categories, targets, folders),
    [categories, targets, folders],
  );

  const toggleFolder = (folderID: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.has(folderID) ? next.delete(folderID) : next.add(folderID);
      return next;
    });

  const renderRow = (row: CategoryRowData) => (
    <CategoryRow
      key={row.id}
      row={row}
      onEdit={setEditingCategory}
      onDelete={deleteCategory}
    />
  );

  return (
    <div className="budget-table-container">
      <table className="budget-table">
        <caption>Monthly budget by category</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Assigned</th>
            <th scope="col">Spent</th>
            <th scope="col">Remaining</th>
            <th scope="col">Progress</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>

        {grouped.map(({ folder, rows }) => {
          const isCollapsed = collapsed.has(folder.id);
          return (
            <tbody key={folder.id}>
              <tr className="budget-folder-row">
                <td colSpan={COLUMN_COUNT}>
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleFolder(folder.id)}
                  >
                    <span aria-hidden="true">{isCollapsed ? "▸" : "▾"}</span>{" "}
                    {folder.name}
                  </button>
                </td>
              </tr>

              {!isCollapsed && rows.map(renderRow)}

              {!isCollapsed && rows.length === 0 && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="budget-folder-empty">
                    No categories in this folder
                  </td>
                </tr>
              )}
            </tbody>
          );
        })}

        {uncategorized.length > 0 && (
          <tbody>{uncategorized.map(renderRow)}</tbody>
        )}
      </table>

      {editingCategory && (
        <Modal isOpen={true} onClose={() => setEditingCategory(null)}>
          <CategoryForm
            onSubmit={() => {}}
            onCancel={() => setEditingCategory(null)}
            category={editingCategory}
          />
        </Modal>
      )}
    </div>
  );
}

export default BudgetTable;
