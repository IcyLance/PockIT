import { useRef, useState } from "react";
import Select from "react-select";
import Modal from "../components/Modal";
import type { Account } from "../ts/interfaces";
import { useBudgetStore } from "../ts/store";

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
    <>
      <div>
        <button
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
          <div style={{ width: "300px" }}></div>
          <input type="text" placeholder="Account name" ref={nameInput}></input>
          <br />
          <Select
            options={accTypeOptions}
            onChange={(s) => {
              s
                ? (accTypeInput.current = s.value)
                : (accTypeInput.current = "");
            }}
          ></Select>
          <br />
          <input
            type="number"
            placeholder="Starting Balance"
            ref={balanceInput}
          ></input>
          <br />
          <br />
          <br />
          <br />

          <button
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
        </Modal>
      </div>
    </>
  );
};

export default AccountsPage;
