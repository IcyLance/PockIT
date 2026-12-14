import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import type { Transaction } from "../ts/interfaces";
import TransactionRow from "./TransactionRow";
import SelectionPopup from "./SelectionPopup";
import AddTransactionBtn from "./AddTransactionBtn";
import { useBudgetStore } from "../ts/store";
import SplitRow from "./SplitRow";


interface TransactionTableProps {
  transactions: Transaction[];
  onReconcile?: () => void;
}

type DisplayRow =
  | { kind: "single"; t: Transaction }
  | { kind: "split"; groupID: string; lines: Transaction[] };

const TransactionTable = ({ transactions, onReconcile }: TransactionTableProps) => {
  const [selectedIds, setSelectedIds] = useState<
    Set<Transaction["transactionID"]>
  >(new Set());
  const [showAddTransaction, setShowAddTransaction] = useState(false);
  const removeTransactions = useBudgetStore((s) => s.removeTransactions);
  const categories = useBudgetStore((s) => s.categories);
  const categoryNames = useMemo(
    () =>
      new Map(
        categories.map((category) => [category.categoryID, category.name]),
      ),
    [categories],
  );
  const getCategoryName = (id: string | null) => {
    if (!id) return "Uncategorized";
    return categoryNames.get(id) ?? "Unknown category";
  };

  const rows = useMemo(() => {
    const out: DisplayRow[] = [];
    const groups = new Map<string, Extract<DisplayRow, { kind: "split" }>>();
    for (const t of transactions) {
      if (!t.splitID) {
        out.push({ kind: "single", t });
        continue;
      }
      let g = groups.get(t.splitID);
      if (!g) {
        g = { kind: "split", groupID: t.splitID, lines: [] };
        groups.set(t.splitID, g);
        out.push(g); // group sits where its first line appears
      }
      g.lines.push(t);
    }
    return out;
  }, [transactions]);

  const toggle = (id: Transaction["transactionID"]) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleMany = (ids: Transaction["transactionID"][]) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allSelected = ids.every((id) => next.has(id));
      ids.forEach((id) => (allSelected ? next.delete(id) : next.add(id)));
      return next;
    });
  };

  const deleteSelectedTransactions = () => {
    removeTransactions(Array.from(selectedIds));
    clearSelection(); // otherwise the popup stays up with a stale count
  };

  const clearSelection = () => setSelectedIds(new Set());

  return (
    <>
      <button
        type="button"
        className="workspace-button workspace-button-primary add-transaction-button"
        aria-expanded={showAddTransaction}
        onClick={() => setShowAddTransaction(true)}
        >
          Add transaction
        </button>
      {showAddTransaction && (
        <AddTransactionBtn onDone={() => setShowAddTransaction(false)} />
      )}
      {onReconcile && (
        <button
          type="button"
          className="workspace-button workspace-button-primary reconcile-button"
          onClick={onReconcile}
        >
          Reconcile
        </button>
      )}
      <div className="transactions-table-container">
        <table className="transactions-table" style={{width: "100%", borderCollapse: "collapse"}}>
          <thead>
            <tr>
              <th style={{width: "30px"}}><Check size={20}/></th>
              <th>Date</th>
              <th>Payee</th>
              <th>Category</th>
              <th>Memo</th>
              <th>Inflow</th>
              <th>Outflow</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) =>
              r.kind === "single" ? (
                <TransactionRow
                  key={r.t.transactionID}
                  transaction={r.t}
                  categoryName={getCategoryName(r.t.categoryID)}
                  selected={selectedIds.has(r.t.transactionID)}
                  onToggle={toggle}
                />
              ) : (
                <SplitRow
                  key={r.groupID}
                  lines={r.lines}
                  getCategoryName={getCategoryName}
                  selected={r.lines.every((l) =>
                    selectedIds.has(l.transactionID),
                  )}
                  onToggle={() =>
                    toggleMany(r.lines.map((l) => l.transactionID))
                  }
                />
              ),
            )}
          </tbody>
        </table>
      </div>

      <SelectionPopup
        count={selectedIds.size}
        onClose={clearSelection}
        onDelete={deleteSelectedTransactions}
      />
    </>
  );
};

export default TransactionTable;
