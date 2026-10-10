# AI Workspace Agent

A self-hosted AI pair programmer that chats about your local codebase and
proposes file changes as a reviewable diff before anything is written to disk.

Built as a Turborepo monorepo: a NestJS backend that owns filesystem access
and orchestrates tool-calling against the DeepSeek API, and a Next.js
frontend for the chat + diff-review UI.

## Why this exists

Tools like Claude Code, Cursor, and DeepSeek's own `dsh` all follow the same
core pattern: a local process with real filesystem access, fronted by a chat
UI, that calls an LLM with "tools" (read file, list directory, propose edit)
instead of just returning text. This project is a from-scratch, minimal
implementation of that pattern, built to understand how the pieces fit
together end to end.

## Architecture

```
apps/
  backend/   NestJS API - workspace registration, file tools, DeepSeek
             tool-calling loop, staged-edit approval
  web/       Next.js UI - workspace picker, chat, diff review
packages/
  shared-types/  TypeScript contracts shared by both apps (ToolCall,
                 ProposedEdit, chat request/response shapes)
```

## Design decisions

- **Edits are staged, never written directly.** `propose_edit` only creates
  a pending diff in memory. A file only changes on disk after the user
  clicks Accept in the UI, which calls a separate `apply` endpoint. This is
  the same "review before write" pattern Cursor/Claude Code use, and it's
  the difference between "helpful agent" and "agent that can silently wreck
  your repo."
- **Every filesystem path is resolved against the workspace root and
  rejected if it escapes it** (`WorkspaceService.resolveSafePath`), to stop
  path-traversal attempts (`../../etc/passwd`-style paths) from an
  unpredictable model output.
- **VS Code needs no special integration for v1.** If you have the same
  folder open in VS Code, VS Code's own filesystem watcher picks up any
  change the moment `apply` writes to disk. A dedicated VS Code extension
  (inline diff, accept/reject in-editor) is a natural v2, not a requirement
  for the core loop to work.
- **Shared types package** keeps the backend's tool-call/edit shapes and the
  frontend's expectations from drifting apart as the project grows.

## Setup

1. Install dependencies from the repo root:
   ```bash
   pnpm install
   ```
2. Copy the backend environment template and set the model key:
   ```bash
   cp apps/backend/.env.example apps/backend/.env
   # then edit apps/backend/.env
   ```
3. Start PostgreSQL, create an `ai_agent` database, and set `DATABASE_URL` in
   `apps/backend/.env`. For a local database, the example format is:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ai_agent?schema=public"
   ```
4. Apply the existing schema migrations:
   ```bash
   pnpm --filter @ai-agent/backend prisma:migrate:deploy
   ```
5. Configure Google sign-in. Create an OAuth 2.0 Web application client and add this exact authorized redirect URI:
   ```text
   http://localhost:4000/auth/google/callback
   ```
   Put its client ID and secret in `apps/backend/.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Set `GOOGLE_CALLBACK_URL` and `FRONTEND_ORIGIN` there if your local ports differ.
6. Run everything:
   ```bash
   pnpm dev
   ```
7. Open `http://localhost:3000`, sign in with Google, connect a project folder, and start chatting.

Use `pnpm --filter @ai-agent/backend prisma:studio` to inspect the database.

## Current scope

- Chat with tool-calling: `read_file`, `list_directory`, `propose_edit`
- Diff review UI with Accept/Reject
- Google sign-in with database-backed app sessions
- Per-user workspace ownership and chat history persistence

## Not yet built (possible next steps)

- User-managed LLM provider keys and per-chat model selection
- A real diff algorithm/library instead of the naive line-by-line one
- A VS Code extension for inline diff review
- Multi-file context search instead of relying on the model to ask for
  files by name
- Sandboxed shell command execution as an additional tool

## Run with Docker

1. Copy `apps/backend/.env.example` to `apps/backend/.env` and set the API and Google OAuth credentials.
2. In the Google OAuth client, use `http://localhost:4000/auth/google/callback` as the authorized redirect URI.
3. Start the complete stack from the repository root:
   ```bash
   docker compose up --build
   ```
4. Open `http://localhost:3000`. The backend applies database migrations when it starts. PostgreSQL data is stored in the `postgres_data` volume.
