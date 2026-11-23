import { RowActionsMenu } from "./RowActionsMenu";
import { formatMoney } from "../lib/format";
import { useMemo, useState } from "react";
import type { Category, CategoryTarget, Folder } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";

type BudgetTableProps = {
  categories: Category[];
  targets: CategoryTarget[];
  folders: Folder[];
};

type CategoryRowData = Category & {
  target?: number;
  spent: number;
};

//TODO functions
function onDeleteCategory() {}
function onEditCategory() {}

// CategoryRow Component used by the table
function CategoryRow({ row }: { row: CategoryRowData }) {
  const deleteCategory = useBudgetStore((s) => s.deleteCategory);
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
        <RowActionsMenu
          label={`Actions for ${row.name}`}
          onEdit={() => {}}
          onDelete={() => deleteCategory(row.categoryID)}
        />
      </td>
    </tr>
  );
}

function BudgetTable({ categories, targets, folders }: BudgetTableProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const COLUMN_COUNT = 5;

  const toggleFolder = (folderID: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(folderID)) next.delete(folderID);
      else next.add(folderID);
      return next;
    });
  };

  // Create table rows grouping categories w/ folders. uncategorized=categories with no matching folderID
  const { grouped, uncategorized } = useMemo(() => {
    const categoryRows = categories.map((category) => {
      const target = targets.find((t) => t.categoryID === category.categoryID);
      const categorySpent = 10; // TODO: figure out best way to get category spent amount
      return { ...category, target: target?.amount, spent: categorySpent };
    });

    const folderIDs = new Set(folders.map((f) => f.folderID));

    const grouped = folders.map((folder) => ({
      folder,
      categoryRows: categoryRows.filter((r) => r.folderID === folder.folderID),
    }));

    // Categories with no folder, or a folderID that doesn't match any folder
    const uncategorized = categoryRows.filter(
      (r) => !r.folderID || !folderIDs.has(r.folderID),
    );

    return { grouped, uncategorized };
  }, [categories, targets, folders]);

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
          </tr>
        </thead>

        {grouped.map(({ folder, categoryRows }) => {
          const isCollapsed = collapsed.has(folder.folderID);

          return (
            <tbody key={folder.folderID}>
              <tr
                className="budget-folder-row"
                onClick={() => toggleFolder(folder.folderID)}
              >
                <td colSpan={COLUMN_COUNT}>
                  <span aria-hidden="true">{isCollapsed ? "▸" : "▾"}</span>{" "}
                  {folder.name}
                </td>
              </tr>

              {!isCollapsed &&
                categoryRows.map((row) => (
                  <CategoryRow key={row.categoryID} row={row} />
                ))}

              {!isCollapsed && categoryRows.length === 0 && (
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
          <tbody>
            {uncategorized.map((row) => (
              <CategoryRow key={row.categoryID} row={row} />
            ))}
          </tbody>
        )}
      </table>
    </div>
  );
}

export default BudgetTable;
