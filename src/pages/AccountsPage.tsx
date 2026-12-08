import { useRef, useState } from "react";
import Select from "react-select";
import Modal from "../components/Modal";
import type { Account } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";
import "@styles/Workspace.css";

function submitAccount(a: Account, addAccount: (a: Account) => void) {
  addAccount(a);
}

const AccountsPage = () => {
  const [showModal, setShowModal] = useState(false);
  const accounts = useBudgetStore((s) => s.accounts);
  const addAccount = useBudgetStore((s) => s.addAccount);

  const accTypeOptions = [
    { value: "cash", label: "Cash Account" },
    { value: "loan", label: "Loan Account" },
  ];

  const nameInput = useRef<HTMLInputElement>(null);
  const accTypeInput = useRef<string>("");
  const balanceInput = useRef<HTMLInputElement>(null);

  return (
    <section className="workspace-page">
      <h1 className="workspace-title">Accounts</h1>
      <p className="workspace-description">Manage your accounts.</p>
      <div className="workspace-card">
        <button
          type="button"
          className="workspace-button workspace-button-primary"
          onClick={() => {
            setShowModal(true);
          }}
        >
          Create New Bank Account
        </button>

        <Modal
          isOpen={showModal}
          onClose={() => {
            setShowModal(false);
          }}
        >
          <div className="workspace-form">
            <h2>Create account</h2>
            <label htmlFor="account-name">Account name</label>
            <input id="account-name" type="text" placeholder="Account name" ref={nameInput}></input>
            <label htmlFor="account-type">Account type</label>
            <Select
              inputId="account-type"
              classNamePrefix="workspace-select"
              options={accTypeOptions}
              onChange={(s) => {
                accTypeInput.current = s?.value ?? "";
              }}
            ></Select>
            <label htmlFor="account-balance">Starting balance</label>
            <input
              id="account-balance"
              type="number"
              placeholder="Starting Balance"
              ref={balanceInput}
            ></input>
            <button
              type="button"
              className="workspace-button workspace-button-primary"
              onClick={() => {
                if (!nameInput.current || nameInput.current.value == "") {
                  alert("please name the account");
                  return;
                }
                console.log(accTypeInput.current);
                if (accTypeInput.current == "") {
                  alert("please select an account type");
                  return;
                }
                if (!balanceInput.current || balanceInput.current.value == "") {
                  alert("please add a balance to the account");
                  return;
                }

                submitAccount(
                  {
                    accountID: crypto.randomUUID(),
                    budgetID: "c5404f4f-f2bf-4552-a726-1c4d00fd7d9f",
                    name: nameInput.current.value,
                    type: accTypeInput.current,
                    balance: Number(balanceInput.current.value),
                  },
                  addAccount,
                );
                setShowModal(false);
              }}
            >
              Save
            </button>
          </div>
        </Modal>
      </div>
    </section>
  );
};

export default AccountsPage;
