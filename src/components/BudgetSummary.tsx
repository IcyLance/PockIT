import { formatMoney } from "../lib/format";
import { useBudgetStore } from "../ts/store";

type BudgetSummaryProps = { assigned: number; spent: number };

function BudgetSummary({ assigned, spent }: BudgetSummaryProps) {
  const accounts = useBudgetStore((s) => s.accounts);

  const acctTotal = accounts.reduce(
    (total, acct) => total + acct.balance,
    0
  );
  const cards = [
    { label: "Ready to Assign", value: acctTotal - assigned},
    { label: "Assigned", value: assigned },
    { label: "Spent", value: spent },
    { label: "Remaining", value: assigned - spent },
  ];

  return (
    <div className="workspace-summary">
      {cards.map((card) => (
        <div className="workspace-summary-card" key={card.label}>
          <p>{card.label}</p>
          <h3>{formatMoney(card.value)}</h3>
        </div>
      ))}
    </div>
  );
}

export default BudgetSummary;
