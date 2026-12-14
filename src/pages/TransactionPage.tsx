
import { useBudgetStore } from "../ts/store";
import { useParams } from "react-router";
import TransactionTable from "../components/TransactionTable";
import { useMemo, useState } from "react";
import { useSession } from "../hooks/useSession";
import "@styles/Workspace.css";
import "@styles/TransactionPage.css";
import ConfirmationDialog from "../components/ConfirmationDialog";




const TransactionPage = () => {
    const transactions = useBudgetStore((s) => s.transactions);
    const { id } = useParams();
    const { session, loading } = useSession();
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [reconciling, setReconciling] = useState(false)
    const [reconcileError, setReconcileError] = useState("")
    const accounts = useBudgetStore((s) => s.accounts);
    const reconcileAccount = useBudgetStore((s) => s.reconcileAccount)

    

    const accountTransactions = useMemo(() => {
        const list = id ? transactions.filter((t) => t.accountID === id) : transactions;
        return [...list].sort((a, b) => b.date.getTime() - a.date.getTime());
    }, [transactions, id]);
    if (loading) return <p>Loading...</p>;
    if (!session) return <p>Please log in to see your transactions.</p>;
    return(
        <section className="workspace-page">
            <h1 className="workspace-title">Transactions</h1>
            <p className="workspace-description">View and manage your transactions.</p>
            <TransactionTable
                key={id}
                transactions={accountTransactions}
                onReconcile={id ? () => { setReconcileError(""); setConfirmOpen(true); } : undefined}
            />
            {reconcileError && <p role="alert">{reconcileError}</p>}
            {confirmOpen && (
                <ConfirmationDialog
                    title="Reconcile account?"
                    description={`Is your account balance $${accounts.find((a) => a.accountID == id )?.balance}?`}
                    confirmLabel="Reconcile"
                    busy={reconciling}
                    onCancel={() => {
                        setConfirmOpen(false)
                    }}
                    onConfirm={async () => {
                        if (!id || reconciling) return
                        setReconciling(true)
                        setReconcileError("")
                        try {
                            await reconcileAccount(id)
                            setConfirmOpen(false)
                        } catch (error) {
                            console.error("Failed to reconcile account:", error)
                            setConfirmOpen(false)
                            setReconcileError("Unable to reconcile this account. Please try again.")
                        } finally {
                            setReconciling(false)
                        }
                    }}
                />
            )}
        </section>
    )
    
}

export default TransactionPage;
