
import { useBudgetStore } from "../ts/store";
import { useParams } from "react-router";
import type { Transaction } from "../ts/interfaces";
import TransactionTable from "../components/TransactionTable";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "../hooks/useSession";
import { apiFetch } from "../lib/api";
import "@styles/Workspace.css";
import "@styles/TransactionPage.css";
import { parse } from "date-fns";
import ConfirmationDialog from "../components/ConfirmationDialog";




const TransactionPage = () => {
    const transactions = useBudgetStore((s) => s.transactions);
    const { id } = useParams();
    const { session, loading } = useSession();
    const [confirmOpen, setConfirmOpen] = useState(false)
    const accounts = useBudgetStore((s) => s.accounts);
    const replaceTransactions = useBudgetStore((s) => s.replaceTransactions)

    

    const accountTransactions = useMemo(() => {
        const list = id ? transactions.filter((t) => t.accountID === id) : transactions;
        return [...list].sort((a, b) => b.date.getTime() - a.date.getTime());
    }, [transactions, id]);
    //console.log(id, transactions.map(t => t.accountID), accountTransactions)

    const userId = session?.user.id;

    useEffect(() => {
        if (!userId) return;

        let cancelled = false;

        const load = async () => {
            try {
                const res = await apiFetch("/api/transactions");

                if (!res.ok) {
                    throw new Error(`Request failed: ${res.status}`);
                }

                const data = await res.json();

                const mapped: Transaction[] = data.map((t: any) => ({
                    transactionID: t.id, // adjust to match your Transaction interface
                    accountID: t.account_id,
                    payee: t.payee,
                    amount: t.amount,
                    transactionType: t.transaction_type,
                    date: parse(t.date, "yyyy-MM-dd", new Date()),
                    locked: t.is_locked,
                    splitID: t.split_id,
                    categoryID: t.category_id,
                    memo: t.memo,
                }));

                if (!cancelled) console.log(mapped);
            } catch (err) {
                console.error(err);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [userId]);

    if (loading) return <p>Loading...</p>;
    if (!session) return <p>Please log in to see your transactions.</p>;
    return(
        <section className="workspace-page">
            <h1 className="workspace-title">Transactions</h1>
            <p className="workspace-description">View and manage your transactions.</p>
            {id && (
                <button 
                    type="button"
                    className="workspace-button workspace-button-primary reconcile-button" 
                    onClick={() => {setConfirmOpen(true)}}  
                >
                    Reconcile
                </button>
            )}
            <TransactionTable key={id} transactions={accountTransactions}/>
            {confirmOpen && (
                <ConfirmationDialog
                    title="Reconcile account?"
                    description={`Is your account balance $${accounts.find((a) => a.accountID == id )?.balance}?`}
                    confirmLabel="Reconcile"
                    onCancel={() => {
                        setConfirmOpen(false)
                    }}
                    onConfirm={() => {
                        setConfirmOpen(false)
                        const replaceIDs = accountTransactions.map((t) => t.transactionID)
                        const withLock = accountTransactions.map((t): Transaction => ({...t, locked: true}))
                        replaceTransactions(replaceIDs, withLock)
                    }}
                />
            )}
        </section>
    )
    
}

export default TransactionPage;
