import { useState } from "react";
import "@styles/Dashboard.css";

const initialCategories = [
  { name: "Housing", assigned: 1200, spent: 1200 },
  { name: "Food", assigned: 500, spent: 300 },
  { name: "Transport", assigned: 300, spent: 150 },
  { name: "Fun", assigned: 200, spent: 100 },
  { name: "Savings", assigned: 800, spent: 100 },
];

const formatMoney = (amount: number) =>
  amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
  });

function Dashboard() {
  const [categories, setCategories] = useState(initialCategories);
  const [showForm, setShowForm] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [assignedAmount, setAssignedAmount] = useState("");
  const [formError, setFormError] = useState("");

  const assigned = categories.reduce(
    (total, category) => total + category.assigned,
    0
  );

  const spent = categories.reduce(
    (total, category) => total + category.spent,
    0
  );

  return (
    <section className="dashboard">
      <h2>Budget Overview</h2>
      <p className="dashboard-description">
        Keep track of your monthly spending.
      </p>

      <button
        type="button"
        className="add-category-button"
        onClick={() => {
          setShowForm(!showForm);
          setFormError("");
        }}
        aria-expanded={showForm}
        aria-controls="add-category-form"
      >
        {showForm ? "Cancel" : "+ Add Category"}
      </button>

      {showForm && (
        <form
          id="add-category-form"
          className="category-form"
          onSubmit={(event) => {
            event.preventDefault();

            const name = categoryName.trim();
            const amount = Number(assignedAmount);

            if (
              !name ||
              assignedAmount.trim() === "" ||
              !Number.isFinite(amount) ||
              amount < 0
            ) {
              setFormError("Enter a category name and a valid amount.");
              return;
            }

            const alreadyExists = categories.some(
              (category) =>
                category.name.toLowerCase() === name.toLowerCase()
            );

            if (alreadyExists) {
              setFormError("That category already exists.");
              return;
            }

            setCategories((current) => [
              ...current,
              { name, assigned: amount, spent: 0 },
            ]);

            setCategoryName("");
            setAssignedAmount("");
            setFormError("");
            setShowForm(false);
          }}
        >
          <label htmlFor="category-name">Category name</label>
          <input
            id="category-name"
            type="text"
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            maxLength={60}
            required
          />

          <label htmlFor="assigned-amount">Assigned amount ($)</label>
          <input
            id="assigned-amount"
            type="number"
            min="0"
            step="0.01"
            value={assignedAmount}
            onChange={(event) => setAssignedAmount(event.target.value)}
            required
          />

          {formError && <p role="alert">{formError}</p>}

          <button type="submit" className="add-category-button">
            Save Category
          </button>
        </form>
      )}
      <div className="budget-card">
          <p>RTA</p>
          <h3>{formatMoney(assigned)}</h3>
        </div>
      <div className="budget-summary">
        <div className="budget-card">
          <p>Assigned</p>
          <h3>{formatMoney(assigned)}</h3>
        </div>

        <div className="budget-card">
          <p>Spent</p>
          <h3>{formatMoney(spent)}</h3>
        </div>

        <div className="budget-card">
          <p>Remaining</p>
          <h3>{formatMoney(assigned - spent)}</h3>
        </div>
      </div>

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
            {categories.map((category) => {
              const percentage =
                category.assigned > 0
                  ? Math.round(
                      (category.spent / category.assigned) * 100
                    )
                  : 0;

              return (
                <tr key={category.name}>
                  <th scope="row">{category.name}</th>
                  <td>{formatMoney(category.assigned)}</td>
                  <td>{formatMoney(category.spent)}</td>
                  <td>
                    {formatMoney(category.assigned - category.spent)}
                  </td>
                  <td>
                    <div className="budget-progress">
                      <progress
                        max={100}
                        value={Math.min(percentage, 100)}
                        aria-label={`${category.name} budget used`}
                      />
                      <span>{percentage}%</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default Dashboard;