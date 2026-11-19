import { formatMoney } from "../lib/format";
import type { Category, CategoryTarget } from "../ts/interfaces";

type BudgetTableProps = {
  categories: Category[];
  targets: CategoryTarget[];
};

function BudgetTable({ categories, targets }: BudgetTableProps) {
  const rows = categories.map((category) => {
    const target = targets.find((t) => t.categoryID === category.categoryID);
    const categorySpent = 10; // TODO: figure out best way to get category spent amount
    return { ...category, target: target?.amount, spent: categorySpent };
  });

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
        <tbody>
          {rows.map((row) => {
            const percentage = row.target
              ? Math.round((row.target / row.target) * 100)
              : 0;

            return (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td>{row.target ? formatMoney(row.target) : "-"}</td>
                <td>{formatMoney(row.spent)}</td>
                <td>
                  {row.target ? formatMoney(row.target - row.spent) : "-"}
                </td>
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
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default BudgetTable;
