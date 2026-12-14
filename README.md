# PockIT

## Project Overview

PockIT is a web-based personal budgeting application designed
to help users manage their finances in one centralized location.
Users can manage accounts, track transactions, organize their
budgets, and monitor their financial activity through a simple
and user-friendly interface.

This application was developed as a group project for the
Software Engineering course at Dakota State University.

## Features

- Dashboard for viewing financial information.
- Account creation and management.
- Transaction tracking, editing, and deletion.
- Budget organization using categories and folders.
- User authentication through Supabase.
- User profile management.
- Help and Support page with GitHub Issues integration.
- Responsive and consistent user interface.

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| TypeScript | Application development |
| Vite | Development and build tools |
| Supabase | Database and user authentication |
| Cloudflare Workers | Backend API |
| Hono | Backend routing |
| Zustand | Application state management |
| Lucide React | User interface icons |
| CSS | Application styling |

## Getting Started

### Prerequisites

- Node.js
- npm
- Git
- Access to the project's Supabase environment

### Installation

Clone the repository:

```sh
git clone https://github.com/IcyLance/Budget-app.git
cd Budget-app
```

Install the project dependencies:

```sh
npm install
```

### Environment Setup

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

The Supabase client in `src/lib/supabaseClient.ts` requires
both values to be configured.

Only use a publishable key in frontend code. Never expose
a secret or service role key in the frontend.

Configure Row Level Security policies in Supabase for the
tables the application needs to access.

For local Worker development, create a `.dev.vars` file
in the project root:

```env
SUPABASE_SECRET_KEY=your-secret-key
```

Use the same Supabase project for both the frontend and
backend, preferably a dedicated development project.

Never commit secret keys or environment files to GitHub.

## Running the Application

### Full Application

To build the frontend and start the Cloudflare Worker
backend, run:

```sh
npm run preview
```

Open the local URL displayed in the terminal.

This is the recommended method when testing features
that require the backend API.

### Frontend Development

To start the Vite development server:

```sh
npm run dev
```

This starts the frontend only and does not provide
the Worker API.

Open `/landing` for the landing page or `/` for the dashboard.

### Updating Dependencies

After pulling changes or switching branches, run:

```sh
npm install
```

This ensures that any new or updated dependencies are
installed before running the application.

## Application Pages

### Dashboard

Provides users with an overview of their financial information.

### Accounts

Allows users to manage their financial accounts and view
account balances, assets, debt, and net worth.

### Transactions

Allows users to add, view, edit, and delete transactions
associated with their financial accounts.

### Profile

Allows users to manage their personal account information,
including their username and email address.

### Help and Support

Provides users with three options for contacting the
development team and submitting feedback:

- Report a Bug
- Request a Feature
- View Existing Issues

These options link directly to the project's GitHub Issues page.

## Application Styling

The stylesheets are located in `src/styles` and are
imported using the `@styles` alias.

The shared color palette is defined in:

```text
src/styles/index.css
```

Shared color variables include:

- `--page-background`
- `--header-background`
- `--text-color`

The login card, input fields, and buttons have separate
color roles. Individual pages may also have their own
stylesheets.

## Database

PockIT uses Supabase to store and manage application data.

The current database schema includes:

- profiles
- budgets
- budget-members
- accounts
- folders
- categories
- category-targets
- transactions
- alerts

Row Level Security is used to control access to user data.

## Profile and Authentication

Signup saves the username in Supabase Auth user metadata.
Users sign in using their email address.

The profile page loads the username from the `name` field
in the user's `profiles` row through `GET /api/profile`.

Confirmed username changes are saved to that row.
Email changes are handled through Supabase Auth.

Account deletion uses `DELETE /api/account` in the Worker.
The Worker verifies the user's session and deletes only
the authenticated user.

Database delete cascades must be configured for profiles
and related data. Verify these relationships and any
Supabase Storage objects before relying on account deletion.

Direct profile DELETE permissions should not allow users
to delete their profile without deleting their Auth account.

## Testing Database Access

With the development server running, open `/database-test`.

Sign in using an existing Supabase email and password.
The Supabase client stores the session in the browser
until the user signs out.

Select **Read profiles** to display the Supabase response
as JSON, including up to five visible profiles or an error.

An empty result may indicate that the table contains no
rows or that Row Level Security restricts access.

This is a read-only test and is available only during
development.

Restart Vite after modifying `.env.local`.

## Development Guidelines

- Create a separate branch when working on new features.
- Pull the latest changes before beginning development.
- Install updated dependencies after pulling changes.
- Keep components focused on their intended functionality.
- Avoid placing unnecessary database logic in `App.tsx`.
- Test changes locally before committing.
- Use descriptive commit messages.
- Never commit credentials or secret keys.

## Deployment and Security

For deployment, configure `SUPABASE_SECRET_KEY` as a
Cloudflare Worker secret under Settings > Variables and Secrets.

Never place this key in:

- `wrangler.jsonc`
- Frontend code
- Variables beginning with `VITE_`
- Git commits
- Application logs

The secret key bypasses Row Level Security and must
remain accessible only to the backend.

## Planned Improvements

- Add email verification during account registration.
- Add verification for email address changes.

## Bug Reports and Feedback

Users and developers can report bugs, request features,
or view existing issues through GitHub:

[GitHub Issues](https://github.com/IcyLance/Budget-app/issues)

These options are also available through the Help page
within the application.

## Development Team

Developed by:

- Andrew
- Dallas
- Jason
- Will

Dakota State University — Software Engineering