
import { useRef, useState } from "react";
import { Link } from "react-router";
import Select from "react-select";
import Modal from "../components/Modal";
import ConfirmationDialog from "../components/ConfirmationDialog";
import CreateButton from "../components/CreateButton";
import DeleteButton from "../components/DeleteButton";
import type { Account } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import "@styles/Workspace.css";
import "@styles/AccountsPage.css";
import EditButton from "../components/EditButton";
import RenameAccountDialog from "../components/RenameAccountDialog";

const AccountsPage = () => {
  const [showModal, setShowModal] = useState(false);
  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null);
  const [renaming, setRenaming] = useState<Account | null>(null);
  const [savingAccount, setSavingAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [accountError, setAccountError] = useState("");


  const accounts = useBudgetStore((s) => s.accounts);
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
    setAccountError("");
    setShowModal(true);
  };

  const handleSave = async () => {
    if (savingAccount) return;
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

    setSavingAccount(true);
    setAccountError("");
    try {
      await addAccount({
        name: nameInput.current.value.trim(),
        type: accTypeInput.current,
        balance: Number(balanceInput.current.value),
      });
      if (nameInput.current) nameInput.current.value = "";
      if (balanceInput.current) balanceInput.current.value = "";
      accTypeInput.current = "";
      setShowModal(false);
    } catch (error) {
      console.error("Failed to create account:", error);
      setAccountError("Unable to create the account. Please try again.");
    } finally {
      setSavingAccount(false);
    }
  };

  return (
    <div className="workspace-page accounts-page">

      <div className="accounts-header">
        <h1 className="workspace-title">Accounts</h1>
        <p className="workspace-description">Manage your bank accounts and balances.</p>

        <CreateButton text="Create New Bank Account" onClick={openModal} />
        {!showModal && accountError && <p role="alert">{accountError}</p>}
      </div>

      <div className="workspace-summary accounts-summary">

        <div className="workspace-summary-card">
          <p>Total Assets</p>
          <h2>{formatCurrency(totalAssets)}</h2>
        </div>

        <div className="workspace-summary-card">
          <p>Total Debt</p>
          <h2>{formatCurrency(totalDebt)}</h2>
        </div>

        <div className="workspace-summary-card">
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
                        
                        <EditButton 
                          label={`Rename ${account.name}`} 
                          onEdit={() => setRenaming(account)}
                        />

                        <DeleteButton
                          label={`Delete ${account.name}`}
                          onDelete={() => setAccountToDelete(account)}
                        />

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
                className="workspace-button workspace-button-primary"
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
        onClose={() => { if (!savingAccount) setShowModal(false); }}
      >
        <div className="account-modal">

          <h2>Create Bank Account</h2>

          <p className="modal-subtitle">
            Enter your account information below.
          </p>

          <div className="form-group">
            <label htmlFor="account-name">Account Name</label>

            <input
              type="text"
              id="account-name"
              placeholder="e.g. Main Checking Account"
              ref={nameInput}
            />
          </div>

          <div className="form-group">
            <label htmlFor="account-type">Account Type</label>

            <Select
              inputId="account-type"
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
            <label htmlFor="account-balance">Starting Balance</label>

            <input
              type="number"
              id="account-balance"
              step="0.01"
              placeholder="0.00"
              ref={balanceInput}
            />
          </div>

          <div className="modal-actions">
            {accountError && <p role="alert">{accountError}</p>}

            <button
              className="workspace-button"
              onClick={() => setShowModal(false)}
              disabled={savingAccount}
            >
              Cancel
            </button>

            <button
              className="workspace-button workspace-button-primary"
              onClick={handleSave}
              disabled={savingAccount}
            >
              {savingAccount ? "Saving..." : "Save Account"}
            </button>

          </div>

        </div>
      </Modal>

      {accountToDelete && (
        <ConfirmationDialog
          title="Delete bank account?"
          description={`Permanently delete "${accountToDelete.name}" and its transactions? This cannot be undone.`}
          confirmLabel="Delete"
          busy={deletingAccount}
          onCancel={() => setAccountToDelete(null)}
          onConfirm={async () => {
            if (deletingAccount) return;
            setDeletingAccount(true);
            setAccountError("");
            try {
              await removeAccount(accountToDelete.accountID);
            } catch (error) {
              console.error("Failed to delete account:", error);
              setAccountError("Unable to delete the account. Please try again.");
            } finally {
              setAccountToDelete(null);
              setDeletingAccount(false);
            }
          }}
        />
      )}
      <RenameAccountDialog
        key={renaming?.accountID ?? "none"}
        isOpen={renaming !== null}
        account={renaming}
        onClose={() => setRenaming(null)}
      />
    </div>
  );
};

export default AccountsPage;
