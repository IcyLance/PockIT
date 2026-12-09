
import { useBudgetStore } from "../ts/store";
import { useParams } from "react-router";
import type { Transaction } from "../ts/interfaces";
import TransactionTable from "../components/TransactionTable";
import { useEffect } from "react";
import { useSession } from "../hooks/useSession";
import { apiFetch } from "../lib/api";
import "../Workspace.css";
import "./TransactionPage.css";

const TransactionPage = () => {
    const transactions = useBudgetStore((s) => s.transactions);
    const { id } = useParams();
    const { session, loading } = useSession();

    const accountTransactions: Transaction[] = id
        ? transactions.filter(t => t.accountID === id)
        : transactions;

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
                    transactionID: t.id,
                    accountID: t.account_id,
                    payee: t.payee,
                    amount: t.amount,
                    transactionType: t.transaction_type,
                    date: new Date(t.date),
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

    if (!session) {
        return <p>Please sign in to see your transactions.</p>;
    }

    return (
        <>
            <TransactionTable
                key={id}
                transactions={accountTransactions}
            />
        </>
    );
};

export default TransactionPage;
