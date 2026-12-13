import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Select from "react-select";
import { useBudgetStore } from "../ts/store";
import { formatMoney } from "../lib/format";
import Modal from "./Modal";
import { ArrowBigDown } from "lucide-react";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  initialFromID?: string; // optional: pre-select the source category
};

function TransferDialog({ isOpen, onClose, initialFromID }: Props) {
  const categories = useBudgetStore((s) => s.categories);
  const categoryTargets = useBudgetStore((s) => s.categoryTargets);
  const categorySpending = useBudgetStore((s) => s.categorySpending);
  const transferAllocation = useBudgetStore((s) => s.transferAllocation);

  const [fromID, setFromID] = useState("");
  const [toID, setToID] = useState("");
  const [text, setText] = useState("0.00"); // string so typing "12." works
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // reset the form every time the dialog opens
  useEffect(() => {
    if (!isOpen) return;
    setFromID(initialFromID ?? "");
    setToID("");
    setText("0.00");
    setError("");
    setBusy(false);
  }, [isOpen, initialFromID]);

  // what each category can give up: assigned minus spent, in cents
  const availableCents = useMemo(() => {
    const spent = new Map(categorySpending.map((s) => [s.categoryID, -s.amount]));
    return new Map(
      categoryTargets.map((t) => [
        t.categoryID,
        Math.max(0, Math.round((t.amount - (spent.get(t.categoryID) ?? 0)) * 100)),
      ]),
    );
  }, [categoryTargets, categorySpending]);

  const fromOptions = categories
    .filter((c) => (availableCents.get(c.categoryID) ?? 0) > 0)
    .map((c) => ({
      value: c.categoryID,
      label: `${c.name} (${formatMoney((availableCents.get(c.categoryID) ?? 0) / 100)} available)`,
    }));

  const toOptions = categories
    .filter((c) => c.categoryID !== fromID)
    .map((c) => ({ value: c.categoryID, label: c.name }));

  const maxCents = availableCents.get(fromID) ?? 0;
  // the slider and the text box both read from this one value
  const cents = Math.min(maxCents, Math.max(0, Math.round((parseFloat(text) || 0) * 100)));
  const valid = !!fromID && !!toID && fromID !== toID && cents > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    setError("");
    try {
      await transferAllocation(fromID, toID, cents / 100);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Transfer failed");
      setBusy(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2>Move money between categories</h2>

        <label>From</label>
        <Select
          options={fromOptions}
          value={fromOptions.find((o) => o.value === fromID) ?? null}
          placeholder="Select category..."
          onChange={(o) => {
            const id = o?.value ?? "";
            setFromID(id);
            setText("0.00");
            if (id === toID) setToID("");
          }}
        />
        <label>To</label>
        <ArrowBigDown size={20} />

        <Select
          options={toOptions}
          value={toOptions.find((o) => o.value === toID) ?? null}
          placeholder="Select category..."
          onChange={(o) => setToID(o?.value ?? "")}
        />

        <label>Amount</label>
        <input
          type="range"
          min={0}
          max={maxCents}
          step={1}
          value={cents}
          disabled={!fromID}
          onChange={(e) => setText((Number(e.target.value) / 100).toFixed(2))}
        />
        <br/>
        <input
          type="text"
          inputMode="decimal"
          aria-label="Amount to move"
          value={text}
          disabled={!fromID}
          onChange={(e) => /^\d*\.?\d{0,2}$/.test(e.target.value) && setText(e.target.value)}
          onBlur={() => setText((cents / 100).toFixed(2))} // snap back inside the limit
        />
        {fromID && <small>Up to {formatMoney(maxCents / 100)}</small>}

        {error && <p role="alert">{error}</p>}

        <div>
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={!valid || busy}>
            {busy ? "Moving…" : "Move money"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default TransferDialog;