# Mickey's Template

A minimal full-stack starting point with a React client and an independent Node API.

## Stack

| Layer      | Tools                                      |
| ---------- | ------------------------------------------ |
| Web        | React, TypeScript, Vite, styled-components |
| API        | Node, TypeScript, native HTTP server       |
| Tooling    | npm workspaces, Prettier, Oxlint, Vitest   |
| Containers | Docker Compose, Nginx                      |

## Use this template

1. Select **Use this template** on GitHub and create a new repository.
2. Replace the repository name, README title, page metadata, and starter screen with the new product identity.
3. Update the root package name if the project needs a distinct package identity. The private workspace names can remain `@project/web` and `@project/api`.
4. Keep `@project/*` as the internal web import alias or replace it consistently in the TypeScript and Vite configurations.

## Start locally

Requires Node 24 and npm 11. The repository includes `.nvmrc` for selecting the expected runtime.

```bash
nvm use
npm install
npm run dev
```

The web app runs at `http://localhost:5173` and proxies `/api` requests to the API at `http://localhost:3000`.

## Start with Docker

```bash
docker compose up --build
```

Open `http://localhost:5173`. Nginx serves the built client and proxies `/api` requests to the API container.

## Commands

| Command                | Purpose                                   |
| ---------------------- | ----------------------------------------- |
| `npm run dev`          | Run the web and API development servers   |
| `npm run build`        | Build both workspaces                     |
| `npm run typecheck`    | Type-check both workspaces                |
| `npm test`             | Run API and React tests                   |
| `npm run lint`         | Lint application code                     |
| `npm run format`       | Format the repository                     |
| `npm run format:check` | Verify formatting without writing changes |

## Structure

```text
apps/
  api/  Node API
  web/
    src/
      app/         Application composition
      client/      Client-server communication and state
      components/  Reusable React components
      themes/      Barrel-exported visual system
compose.yaml
```

Imports across web source directories use the `@project/*` alias rooted at `apps/web/src`.

## Automation

GitHub Actions verifies formatting, linting, types, tests, application builds, Compose configuration, and Docker images on pushes and pull requests. Dependabot checks npm, Docker, and GitHub Actions dependencies weekly.

## License

MIT
