import { useMemo, useRef, useState } from "react";
import { ChevronRight, Folder as FolderIcon, FolderX } from "lucide-react";
import { formatMoney } from "../lib/format";
import type {
  Category,
  CategorySpending,
  CategoryTarget,
  Folder,
  Transaction,
} from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import EditButton from "./EditButton";
import DeleteButton from "./DeleteButton";
import CategoryDialog from "./CategoryDialog";
import FolderForm from "./FolderForm";
import ConfirmationDialog from "./ConfirmationDialog";

const COLUMN_COUNT = 6;

// Data that goes in each row
export type CategoryRowData = Category & { target?: number; spent: number };

type BudgetTableProps = {
  categories: Category[];
  spending: Transaction[];
  targets: CategoryTarget[];
  folders: Folder[];
};

// Helper function to group categories under their associated folder
function buildBudgetRows(
  categories: Category[],
  targets: CategoryTarget[],
  spending: Transaction[],
  folders: Folder[],
) {
  const DEFAULT_CATEGORY_KEY = "uncategorized";

  const targetByCategory = new Map(
    targets.map((t) => [t.categoryID, t.amount]),
  );

  const spendingByCategory = new Map<string, number>();
  var defaultCategoryOutflow = 0;
  var defaultCategoryInflow = 0;
  for (const t of spending) {
    if(!t.categoryID) {
      Number(t.amount) >= 0 ? defaultCategoryInflow += t.amount : defaultCategoryOutflow -= t.amount;
    }
    const key = t.categoryID || DEFAULT_CATEGORY_KEY;
    spendingByCategory.set(key, (spendingByCategory.get(key) ?? 0) - Number(t.amount));
  }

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

  return { grouped, uncategorized, defaultCategoryOutflow, defaultCategoryInflow };
}

// ---- Category Row Component ----
type CategoryRowProps = {
  row: CategoryRowData;
  onEdit: (row: CategoryRowData) => void;
  onDelete: (row: CategoryRowData) => void;
  deleting: boolean;
};

function BudgetAmounts({ name, target, spent }: { name: string; target?: number; spent: number }) {
  const hasTarget = target !== undefined;
  const overBudget = hasTarget && spent > target;
  const percentage = target
    ? Math.max(0, Math.round((spent / target) * 100))
    : 0;

  return (
    <>
      <td>{hasTarget ? formatMoney(target) : "-"}</td>
      <td>{formatMoney(spent)}</td>
      <td className={overBudget ? "budget-overspent" : undefined}>
        {hasTarget ? formatMoney(target - spent) : "-"}
      </td>
      <td>
        {hasTarget ? (
          <div className={overBudget ? "budget-progress budget-progress-over" : "budget-progress"}>
            <progress
              max={100}
              value={target === 0 && overBudget ? 100 : Math.min(percentage, 100)}
              aria-label={`${name} budget used${overBudget ? ", over budget" : ""}`}
            />
            <span>{target === 0 && overBudget ? "Over budget" : `${percentage}%`}</span>
          </div>
        ) : (
          "-"
        )}
      </td>
    </>
  );
}

function sumBudgetRows(rows: CategoryRowData[], additionalSpent?: number) {
  const totals = rows.reduce(
    (sum, row) => ({
      target: sum.target + Math.round((row.target ?? 0) * 100),
      spent: sum.spent + Math.round(row.spent * 100),
    }),
    { target: 0, spent: 0 },
  );
  return { target: totals.target / 100, spent: (totals.spent + Math.round(additionalSpent ? additionalSpent * 100 : 0)) / 100 };
}

function CategoryRow({ row, onEdit, onDelete, deleting }: CategoryRowProps) {
  return (
    <tr>
      <th scope="row" className="budget-category-name">{row.name}</th>
      <BudgetAmounts name={row.name} target={row.target} spent={row.spent} />
      <td>
        <div className="budget-row-actions">
          <EditButton label={`Edit ${row.name}`} onEdit={() => onEdit(row)} />
          <DeleteButton label={`Delete ${row.name}`} onDelete={() => onDelete(row)} disabled={deleting} />
        </div>
      </td>
    </tr>
  );
}

// ---- Folder Row Component ----
type FolderToggleProps = {
  name: string;
  isCollapsed: boolean;
  onToggle: () => void;
  noFolder?: boolean;
};

function FolderToggle({ name, isCollapsed, onToggle, noFolder = false }: FolderToggleProps) {
  const Icon = noFolder ? FolderX : FolderIcon;
  return (
    <button
      type="button"
      className="budget-folder-toggle"
      aria-expanded={!isCollapsed}
      onClick={onToggle}
    >
      <ChevronRight className="budget-folder-chevron" size={16} aria-hidden="true" />
      <Icon size={18} aria-hidden="true" />
      {name}
    </button>
  );
}

type FolderRowProps = {
  folder: Folder;
  rows: CategoryRowData[];
  isCollapsed: boolean;
  onToggle: (folderID: string) => void;
  onEdit: (row: Folder) => void;
  onDelete: (folder: Folder) => void;
  deleting: boolean;
};

function FolderRow({
  folder,
  rows,
  isCollapsed,
  onToggle,
  onEdit,
  onDelete,
  deleting,
}: FolderRowProps) {
  const totals = sumBudgetRows(rows);
  return (
    <tr className="budget-folder-row">
      <td>
        <FolderToggle name={folder.name} isCollapsed={isCollapsed} onToggle={() => onToggle(folder.folderID)} />
      </td>
      <BudgetAmounts name={folder.name} {...totals} />
      <td>
        <div className="budget-row-actions">
          <EditButton label={`Edit ${folder.name}`} onEdit={() => onEdit(folder)} />
          <DeleteButton label={`Delete ${folder.name}`} onDelete={() => onDelete(folder)} disabled={deleting} />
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
  const [noneCollapsed, setNoneCollapsed] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<CategoryRowData | null>(null);
  const [editingFolder, setEditingFolder] = useState<Folder | null>(null);
  const [pendingDeletion, setPendingDeletion] = useState<
    | { type: "category"; item: CategoryRowData }
    | { type: "folder"; item: Folder }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deletingRef = useRef(false);
  const deleteTriggerRef = useRef<HTMLElement | null>(null);

  const { grouped, uncategorized, defaultCategoryOutflow, defaultCategoryInflow } = useMemo(
    () => buildBudgetRows(categories, targets, spending, folders),
    [categories, targets, spending, folders],
  );

  const toggleFolder = (folderID: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(folderID)) next.delete(folderID);
      else next.add(folderID);
      return next;
    });

  function cancelDeletion() {
    setPendingDeletion(null);
    deleteTriggerRef.current?.focus();
  }

  async function confirmDeletion() {
    if (!pendingDeletion || deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setDeleteError(null);
    setPendingDeletion(null);
    try {
      if (pendingDeletion.type === "category") {
        await deleteCategory(pendingDeletion.item.categoryID);
      } else {
        await deleteFolder(pendingDeletion.item.folderID);
      }
    } catch (error) {
      console.error("Failed to delete budget item:", error);
      setDeleteError(`Could not delete "${pendingDeletion.item.name}". Please try again.`);
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  const renderRow = (row: CategoryRowData) => (
    <CategoryRow
      key={row.categoryID}
      row={row}
      onEdit={setEditingCategory}
      deleting={deleting}
      onDelete={(item) => {
        deleteTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setDeleteError(null);
        setPendingDeletion({ type: "category", item });
      }}
    />
  );

  return (
    <div className="budget-table-container">
      {deleting && <p className="budget-delete-status" role="status">Deleting...</p>}
      {deleteError && <p className="budget-delete-status" role="alert">{deleteError}</p>}
      <table className="budget-table">
        <caption>Monthly budget by category</caption>
        <colgroup>
          <col className="budget-column-name" />
          <col className="budget-column-amount" />
          <col className="budget-column-amount" />
          <col className="budget-column-remaining" />
          <col className="budget-column-progress" />
          <col className="budget-column-actions" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Folder / Category</th>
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
                rows={rows}
                isCollapsed={isCollapsed}
                onToggle={toggleFolder}
                onEdit={setEditingFolder}
                deleting={deleting}
                onDelete={(item) => {
                  deleteTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
                  setDeleteError(null);
                  setPendingDeletion({ type: "folder", item });
                }}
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

        <tbody>
          <tr className="budget-folder-row">
            <td>
              <FolderToggle
                name="No folder"
                isCollapsed={noneCollapsed}
                onToggle={() => setNoneCollapsed((previous) => !previous)}
                noFolder
              />
            </td>
            <BudgetAmounts name="No folder" {...sumBudgetRows(uncategorized )} />
            <td />
          </tr>
          {!noneCollapsed && uncategorized.map(renderRow)}

          {!noneCollapsed && (
              <>
                <tr>
                  <th scope="row" className="budget-category-name">Ready To Assign</th>
                  <BudgetAmounts name="Uncategorized" spent={defaultCategoryOutflow} target={defaultCategoryInflow} />
                  <td />
                </tr>
              </>
            )}
        </tbody>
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
      {pendingDeletion && (
        <ConfirmationDialog
          title={pendingDeletion.type === "category" ? "Delete category?" : "Delete folder?"}
          description={pendingDeletion.type === "category"
            ? `Delete "${pendingDeletion.item.name}"? This will also remove its budget target.`
            : `Delete "${pendingDeletion.item.name}"? Its categories will move to No folder.`}
          confirmLabel="Delete"
          onCancel={cancelDeletion}
          onConfirm={() => { void confirmDeletion(); }}
        />
      )}
    </div>
  );
}

export default BudgetTable;
