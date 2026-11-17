# PockIT

## Run locally

Install dependencies and start Vite:

```sh
npm install
npm run dev
```

Create `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

The client in `src/lib/supabaseClient.ts` is `null` until both values are set. Only use a publishable key in frontend code—never a `service_role` key. Configure Row Level Security policies in Supabase for the tables the app should access.

## Start coding with Supabase

Create a focused component under `src/`, import the client, and query a table there instead of putting database logic in `App.tsx`. For example, an initial read-only `accounts` feature could start like this:

```tsx
import { useEffect, useState } from "react";
import { supabase } from "./lib/supabaseClient";

type Account = {
  id: string;
  name: string | null;
  type: string | null;
  starting_balance: number | null;
};

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);

  useEffect(() => {
    async function loadAccounts() {
      if (!supabase) return;

      const { data, error } = await supabase
        .from("accounts")
        .select("id, name, type, starting_balance");

      if (error) {
        console.error(error);
        return;
      }

      setAccounts(data);
    }

    void loadAccounts();
  }, []);

  return <ul>{accounts.map((account) => <li key={account.id}>{account.name}</li>)}</ul>;
}
```

Then import and render the component from `App.tsx`. The current schema includes `profiles`, `budgets`, `budget-members`, `accounts`, `folders`, `categories`, `category-targets`, `transactions`, and `alerts`. Start with one table and add related queries as the feature needs them. Supabase is configured, but no table queries are currently connected to the app UI.
