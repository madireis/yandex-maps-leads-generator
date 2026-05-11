# Predictive Scrape Frontend

Predictive Scrape is a React frontend for a Yandex Maps extraction platform. It includes a public marketing site, authentication flow, and a protected dashboard for creating, monitoring, and managing extraction jobs.

## What This Repo Contains

- public-facing product pages
- login and registration flows
- authenticated dashboard routes
- job creation and job management UI
- API key, webhook, usage, export, settings, and admin screens

This repository is the frontend only. It expects a compatible backend API to be running separately.

## Tech Stack

- React 18
- TypeScript
- Vite
- React Router
- TanStack Query
- Tailwind CSS
- shadcn/ui and Radix UI
- Framer Motion
- Vitest
- Playwright scaffold

## Getting Started

### Requirements

- Node.js 18+
- npm
- a backend API available at `http://localhost:8001`

### Install

```bash
npm install
```

### Run the App

```bash
npm run dev
```

The frontend runs at `http://localhost:8080`.

During development, Vite proxies `/api/*` requests to the backend at `http://localhost:8001`.

## Scripts

```bash
npm run dev         # start local dev server
npm run build       # build for production
npm run build:dev   # build using development mode
npm run preview     # preview the production build
npm run lint        # run ESLint
npm test            # run Vitest once
npm run test:watch  # run Vitest in watch mode
```

## API Expectations

The frontend client is implemented in `src/lib/api-client.ts` and uses `/api/v1` as the base path.

Authentication currently uses:

- `POST /api/v1/auth/login/access-token`
- `POST /api/v1/auth/register`
- `GET /api/v1/auth/me`
- `PUT /api/v1/auth/me`

The dashboard also expects endpoints for:

- jobs
- job results and job events
- API keys
- webhooks

The auth token is stored in `localStorage` under `auth_token`.

## App Structure

```text
src/
  components/    UI primitives plus auth, layout, and dashboard components
  contexts/      auth and workspace state
  hooks/         shared React hooks
  lib/           API client, analytics, utilities
  pages/         marketing pages, auth pages, and dashboard pages
  test/          test setup and Vitest tests
```

Important entry points:

- `src/main.tsx`: app bootstrap
- `src/App.tsx`: providers and route tree
- `src/contexts/AuthContext.tsx`: session state and user loading
- `src/contexts/WorkspaceContext.tsx`: workspace selection and persistence
- `src/components/auth/ProtectedRoute.tsx`: authenticated route guard
- `src/pages/dashboard/`: core product UI

## Current State

The project is in a good demo and MVP state, but there are still some production-hardening gaps.

- analytics is currently a stub in `src/lib/analytics.ts`
- some content still uses demo-oriented references
- workspace switching is currently backed by `localStorage`
- Playwright is present but not fully configured for real end-to-end coverage
- automated test coverage is still minimal

## Verified Checks

The following commands currently pass locally:

- `npm test`
- `npm run build`

The current production build emits a large chunk-size warning, so route-level code splitting is a likely next optimization.

## Contributing

If you are extending the frontend:

- keep API changes aligned with `src/lib/api-client.ts`
- prefer small, focused UI changes over broad rewrites
- add or update tests for non-trivial behavior where possible
- verify both `npm test` and `npm run build` before pushing

## Notes Before Production Use

Before treating this as production-ready, it would be worth addressing:

- real analytics integration
- stronger test coverage
- removal of remaining placeholder/demo content
- bundle-size optimization
- final review of auth, error handling, and backend contract assumptions
