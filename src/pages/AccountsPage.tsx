
import { useRef, useState } from "react";
import { Link } from "react-router";
import Select from "react-select";
import Modal from "../components/Modal";
import type { Account } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import "./AccountsPage.css";
import "../Workspace.css";

function submitAccount(a: Account, addAccount: (a: Account) => void) {
  addAccount(a);
}

const AccountsPage = () => {
  const [showModal, setShowModal] = useState(false);

  const accounts = useBudgetStore((s) => s.accounts);
  const budgetID = useBudgetStore((s) => s.budgetID);
  const addAccount = useBudgetStore((s) => s.addAccount);
  const removeAccount = useBudgetStore((s) => s.removeAccount);

  const accTypeOptions = [
    { value: "cash", label: "Cash Account" },
    { value: "loan", label: "Loan Account" },
  ];

  const nameInput = useRef<HTMLInputElement>(null);
  const accTypeInput = useRef<string>("");
  const balanceInput = useRef<HTMLInputElement>(null);

  const totalAssets = accounts
    .filter((account) => account.type === "cash")
    .reduce((total, account) => total + Number(account.balance), 0);

  const totalDebt = accounts
    .filter((account) => account.type === "loan")
    .reduce(
      (total, account) => total + Math.abs(Number(account.balance)),
      0
    );

  const netWorth = totalAssets - totalDebt;

  const formatCurrency = (amount: number) =>
    amount.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
    });

  const openModal = () => {
    accTypeInput.current = "";
    setShowModal(true);
  };

  const handleDelete = (account: Account) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${account.name}"?`
    );

    if (confirmed) {
      removeAccount(account.accountID);
    }
  };

  const handleSave = () => {
    if (!nameInput.current?.value.trim()) {
      alert("Please name the account");
      return;
    }

    if (!accTypeInput.current) {
      alert("Please select an account type");
      return;
    }

    if (
      !balanceInput.current ||
      balanceInput.current.value === "" ||
      !Number.isFinite(Number(balanceInput.current.value))
    ) {
      alert("Please enter a valid starting balance");
      return;
    }

    addAccount({
      accountID: crypto.randomUUID(),
      // Temporary local demo fallback until load-user is fixed.
      budgetID: budgetID || "c5404f4f-f2bf-4552-a726-1c4d00fd7d9f",
      name: nameInput.current.value.trim(),
      type: accTypeInput.current,
      balance: Number(balanceInput.current.value),
    });

    nameInput.current.value = "";
    balanceInput.current.value = "";
    accTypeInput.current = "";

    setShowModal(false);
  };

  return (
    <div className="accounts-page">

      <div className="accounts-header">
        <h1>Accounts</h1>
        <p>Manage your bank accounts and balances.</p>

        <button
          className="create-account-btn"
          onClick={openModal}
        >
          + Create New Bank Account
        </button>
      </div>

      <div className="accounts-summary">

        <div className="account-summary-card">
          <p>Total Assets</p>
          <h2>{formatCurrency(totalAssets)}</h2>
        </div>

        <div className="account-summary-card">
          <p>Total Debt</p>
          <h2>{formatCurrency(totalDebt)}</h2>
        </div>

        <div className="account-summary-card">
          <p>Net Worth</p>
          <h2>{formatCurrency(netWorth)}</h2>
        </div>

      </div>

      <div className="accounts-content">

        <div className="accounts-table-container">

          <h2 className="accounts-table-title">
            Your Bank Accounts
          </h2>

          <div className="accounts-table-scroll">
            <table className="accounts-table">

              <thead>
                <tr>
                  <th>Account Name</th>
                  <th>Account Type</th>
                  <th>Balance</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {accounts.map((account) => (
                  <tr key={account.accountID}>

                    <td className="account-name">
                      {account.name}
                    </td>

                    <td>
                      <span className="account-type-badge">
                        {account.type === "cash"
                          ? "Cash Account"
                          : "Loan Account"}
                      </span>
                    </td>

                    <td className="account-balance">
                      {formatCurrency(Number(account.balance))}
                    </td>

                    <td>
                      <div className="account-row-actions">

                        <Link
                          className="view-transactions-btn"
                          to={`/transactions/${encodeURIComponent(
                            account.accountID
                          )}`}
                        >
                          View Transactions
                        </Link>

                        <button
                          className="delete-account-btn"
                          onClick={() => handleDelete(account)}
                        >
                          Delete
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>

          {accounts.length === 0 && (
            <div className="empty-accounts">
              <h2>No accounts yet</h2>
              <p>Create your first bank account to get started.</p>

              <button
                className="create-account-btn"
                onClick={openModal}
              >
                Create Account
              </button>
            </div>
          )}

        </div>

      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
      >
        <div className="account-modal">

          <h2>Create Bank Account</h2>

          <p className="modal-subtitle">
            Enter your account information below.
          </p>

          <div className="form-group">
            <label>Account Name</label>

            <input
              type="text"
              placeholder="e.g. Main Checking Account"
              ref={nameInput}
            />
          </div>

          <div className="form-group">
            <label>Account Type</label>

            <Select
              options={accTypeOptions}
              placeholder="Select account type..."
              onChange={(s) => {
                accTypeInput.current = s ? s.value : "";
              }}
              isClearable
              classNamePrefix="account-select"
            />
          </div>

          <div className="form-group">
            <label>Starting Balance</label>

            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              ref={balanceInput}
            />
          </div>

          <div className="modal-actions">

            <button
              className="cancel-btn"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </button>

            <button
              className="save-account-btn"
              onClick={handleSave}
            >
              Save Account
            </button>

          </div>

        </div>
      </Modal>

    </div>
  );
};

export default AccountsPage;
