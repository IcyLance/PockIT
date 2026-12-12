# PockIT

## Run locally

Install dependencies and start Vite:

```sh
npm install
npm run dev
```

Open `/landing` for the landing page or `/` for the dashboard.

Create `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

The client in `src/lib/supabaseClient.ts` is `null` until both values are set. Only use a publishable key in frontend code—never a `service_role` key. Configure Row Level Security policies in Supabase for the tables the app should access.

## Colors

The stylesheets are in `src/styles` and are imported using the `@styles` alias.
The palette and shared color roles are defined in `src/styles/index.css`. Change
`--page-background`, `--header-background`, `--text-color`, or the other
roles there to update the pages that use them. The login card, input, and
button backgrounds have separate roles.

## Profile details

Signup saves the username in Supabase Auth user metadata; sign-in still uses
email. The profile page loads the username from the `name` in the user's
`profiles` row through `GET /api/profile`. Confirmed username edits are saved
to that row. Email changes are handled by Supabase Auth.

Account deletion uses `DELETE /api/account` in the Worker. It verifies the
session and deletes only that Auth user; the database must have the configured
delete cascades for profiles and related data. Verify those relationships and
any Supabase Storage objects before relying on deletion. Remove any direct
profile DELETE permission that would let clients delete the profile without
deleting the Auth user.

For local Worker development, put `SUPABASE_SECRET_KEY=your-secret-key` in
`.dev.vars` in the project root. That file is ignored by Git. Use the same
Supabase project as the browser client, preferably a dedicated test project.
Run the app through Wrangler (for example, `npm run preview`); `npm run dev`
starts Vite alone and does not provide the Worker API.

For deployment, add `SUPABASE_SECRET_KEY` as a Cloudflare Worker secret under
Settings > Variables and Secrets. Never put it in `wrangler.jsonc`, a `VITE_`
variable, frontend code, Git, or logs. This key bypasses Row Level Security.

## Test database access

With the development server running, open `/database-test`. Sign in with an existing Supabase email and password to test with that user's permissions; the Supabase client stores the session in the browser until you sign out. No password is stored in the application code.

Click **Read profiles** to display the Supabase response as JSON, including up to five profiles visible to the current session or an error. An empty result can mean the table has no rows or that Row Level Security hides them. This is a read-only test. The page is available only in development; restart Vite after changing `.env.local`.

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

Then import and render the component from `App.tsx`. The current schema includes `profiles`, `budgets`, `budget-members`, `accounts`, `folders`, `categories`, `category-targets`, `transactions`, and `alerts`. Start with one table and add related queries as the feature needs them. Apart from the development tester, table queries are not yet connected to the app UI.

## Planned changes

- Add email verification later; it is deferred for now due to current
  Supabase free-account restrictions. (would also need email change verification)
