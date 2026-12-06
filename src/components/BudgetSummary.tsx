import { formatMoney } from "../lib/format";

type BudgetSummaryProps = { assigned: number; spent: number };

function BudgetSummary({ assigned, spent }: BudgetSummaryProps) {
  const cards = [
    { label: "Assigned", value: assigned },
    { label: "Spent", value: spent },
    { label: "Remaining", value: assigned - spent },
  ];

  return (
    <div className="budget-summary">
      {cards.map((card) => (
        <div className="budget-card" key={card.label}>
          <p>{card.label}</p>
          <h3>{formatMoney(card.value)}</h3>
        </div>
      ))}
    </div>
  );
}

export default BudgetSummary;
