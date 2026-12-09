import { useMemo, useState } from "react";
import { formatMoney } from "../lib/format";
import type {
  Category,
  CategorySpending,
  CategoryTarget,
  Folder,
} from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import EditButton from "./EditButton";
import DeleteButton from "./DeleteButton";
import CategoryDialog from "./CategoryDialog";
import FolderForm from "./FolderForm";

const COLUMN_COUNT = 6;

// Data that goes in each row
export type CategoryRowData = Category & { target?: number; spent: number };

type BudgetTableProps = {
  categories: Category[];
  spending: CategorySpending[];
  targets: CategoryTarget[];
  folders: Folder[];
};

// Helper function to group categories under their associated folder
function buildBudgetRows(
  categories: Category[],
  targets: CategoryTarget[],
  spending: CategorySpending[],
  folders: Folder[],
) {
  const targetByCategory = new Map(
    targets.map((t) => [t.categoryID, t.amount]),
  );

  const spendingByCategory = new Map(
    spending.map((t) => [t.categoryID, t.amount * -1]),
  );

  const rows: CategoryRowData[] = categories.map((c) => ({
    ...c,
    target: targetByCategory.get(c.categoryID),
    spent: spendingByCategory.get(c.categoryID) ?? 0,
  }));

  const folderIDs = new Set(folders.map((f) => f.folderID));

  const grouped = folders.map((folder) => ({
    folder,
    rows: rows.filter((r) => r.folderID === folder.folderID),
  }));

  const uncategorized = rows.filter(
    (r) => !r.folderID || !folderIDs.has(r.folderID),
  );

  return { grouped, uncategorized };
}

// ---- Category Row Component ----
type CategoryRowProps = {
  row: CategoryRowData;
  onEdit: (row: CategoryRowData) => void;
  onDelete: (categoryID: string) => void;
};

function CategoryRow({ row, onEdit, onDelete }: CategoryRowProps) {
  const percentage = row.target
    ? Math.max(0, Math.round((row.spent / row.target) * 100))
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
      <td>
        <div className="budget-row-actions">
          <EditButton label={`Edit ${row.name}`} onEdit={() => onEdit(row)} />
          <DeleteButton label={`Delete ${row.name}`} onDelete={() => onDelete(row.categoryID)} />
        </div>
      </td>
    </tr>
  );
}

// ---- Folder Row Component ----
type FolderRowProps = {
  folder: Folder;
  isCollapsed: boolean;
  onToggle: (folderID: string) => void;
  onEdit: (row: Folder) => void;
  onDelete: (folderID: string) => void;
};

function FolderRow({
  folder,
  isCollapsed,
  onToggle,
  onEdit,
  onDelete,
}: FolderRowProps) {
  return (
    <tr className="budget-folder-row">
      <td colSpan={COLUMN_COUNT}>
        <div className="budget-folder-content">
          <button
            type="button"
            className="budget-folder-toggle"
            aria-expanded={!isCollapsed}
            onClick={() => onToggle(folder.folderID)}
          >
            <span aria-hidden="true">{isCollapsed ? "▸" : "▾"}</span>{" "}
            {folder.name}
          </button>
          <div className="budget-row-actions">
            <EditButton label={`Edit ${folder.name}`} onEdit={() => onEdit(folder)} />
            <DeleteButton label={`Delete ${folder.name}`} onDelete={() => onDelete(folder.folderID)} />
          </div>
        </div>
      </td>
    </tr>
  );
}

// ---- table ----
function BudgetTable({
  categories,
  spending,
  targets,
  folders,
}: BudgetTableProps) {
  const deleteCategory = useBudgetStore((s) => s.deleteCategory);
  const deleteFolder = useBudgetStore((s) => s.deleteFolder);

  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [editingCategory, setEditingCategory] =
    useState<CategoryRowData | null>(null);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);

  const { grouped, uncategorized } = useMemo(
    () => buildBudgetRows(categories, targets, spending, folders),
    [categories, targets, spending, folders],
  );

  const toggleFolder = (folderID: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      next.has(folderID) ? next.delete(folderID) : next.add(folderID);
      return next;
    });

  const renderRow = (row: CategoryRowData) => (
    <CategoryRow
      key={row.categoryID}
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
          const isCollapsed = collapsed.has(folder.folderID);
          return (
            <tbody key={folder.folderID}>
              <FolderRow
                folder={folder}
                isCollapsed={isCollapsed}
                onToggle={toggleFolder}
                onEdit={setEditingFolder}
                onDelete={deleteFolder}
              />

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

      <CategoryDialog
        isOpen={editingCategory !== null}
        categoryRowData={editingCategory ?? undefined}
        onClose={() => setEditingCategory(null)}
      />
      <FolderForm
        key={editingFolder?.folderID ?? "none"}
        isOpen={editingFolder !== null}
        folder={editingFolder ?? undefined}
        onCancel={() => setEditingFolder(null)}
      />
    </div>
  );
}

export default BudgetTable;
