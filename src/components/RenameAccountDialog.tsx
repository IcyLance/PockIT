import { useState } from "react";
import type { FormEvent } from "react";
import { useBudgetStore } from "../ts/store";
import type { Account } from "../ts/interfaces";
import Modal from "./Modal";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  account: Account | null;
};

function RenameAccountDialog({ isOpen, onClose, account }: Props) {
  const accounts = useBudgetStore((s) => s.accounts);
  const renameAccount = useBudgetStore((s) => s.renameAccount);

  const [name, setName] = useState(account?.name ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!account || busy) return;

    const trimmed = name.trim();
    if (!trimmed) return setError("Name can't be empty.");
    if (trimmed === account.name) return onClose();

    const duplicate = accounts.some(
      (a) =>
        a.accountID !== account.accountID &&
        a.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) return setError("An account with that name already exists.");

    setBusy(true);
    setError("");
    try {
      await renameAccount(account.accountID, trimmed);
      onClose();
    } catch (err) {
      console.error(err);
      setError("Couldn't rename the account. Please try again.");
      setBusy(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      {account && (
        <form className="workspace-form" onSubmit={handleSubmit}>
          <h2>Rename account</h2>
          <label htmlFor="account-name">Name</label>
          <input
            id="account-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
            required
          />
          {error && <p role="alert">{error}</p>}
          <div className="workspace-form-actions">
            <button type="button" className="workspace-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="workspace-button workspace-button-primary" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

export default RenameAccountDialog;