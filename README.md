# Distributed Color Lab

An interactive demonstration of a shared value across a client and one authoritative server. It separates what the browser requested, what the server committed, and what the browser has confirmed.

## Current scope

Phases 1–3 are implemented, plus polling and server-version guards for the Phase 4 synchronization baseline. State and idempotency records are intentionally in memory, so restarting the API resets them. Replicas, partitions, and durable storage are not implemented.

```text
Browser -- POST /api/color + Idempotency-Key --> API
   |                                              |
   | <-- { color, version, requestId } ---------- |
   |
   +-- GET /api/color ---------------------------> |
```

## Start locally

Node 24 and npm 11 are the supported runtime versions.

```bash
nvm use
npm ci
npm run dev
```

Open `http://localhost:5173`. Docker is also supported:

```bash
docker compose up --build
```

## How it works

| Endpoint            | Purpose                                                  |
| ------------------- | -------------------------------------------------------- |
| `GET /api/color`    | Returns the authoritative color and its server version.  |
| `POST /api/color`   | Commits an allowed color. Requires an `Idempotency-Key`. |
| `GET /api/settings` | Returns the teaching-only response-delay setting.        |
| `PUT /api/settings` | Sets the response delay from 0 to 10,000 ms.             |

Each new color choice gets a new operation ID. Retrying reuses that ID, so the API returns the original result instead of applying the operation again. The API changes its state before delaying its response, which makes an ambiguous timeout repeatable.

The UI polls every five seconds and accepts a state update only when its server version is not older than the value already confirmed locally. The API assigns versions in the order it handles the writes; it does not promise that the last browser click wins.

## Experiments

| Experiment       | Steps                                                      | Expected result                                                                                                               | Concept                   |
| ---------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Normal write     | Choose BLUE with a 0 ms delay.                             | The API commits BLUE and the swatch updates after the response.                                                               | Server authority          |
| Delayed response | Set delay below 2,000 ms, then choose RED.                 | The request remains pending until the server response arrives.                                                                | Request/response boundary |
| Unknown outcome  | Set delay above 2,000 ms, then choose GREEN.               | The client marks the outcome unknown. Refresh later confirms GREEN because the API committed it before delaying its response. | Timeout is not rejection  |
| Retry            | After an unknown outcome, select **Retry same operation**. | The response says it replayed the existing operation; the server version does not increment again.                            | Idempotency               |
| Two clients      | Open two browser windows and write a color in one.         | The other starts stale and converges on its next poll or manual refresh.                                                      | Eventual synchronization  |

## Commands

| Command             | Purpose                      |
| ------------------- | ---------------------------- |
| `npm run dev`       | Starts the web app and API.  |
| `npm run typecheck` | Type-checks both workspaces. |
| `npm test`          | Runs API and web tests.      |
| `npm run build`     | Builds both workspaces.      |
| `npm run lint`      | Lints application code.      |

## Limitations

- The API holds all data in memory, so a restart loses the color, version, settings, and processed operation IDs.
- Idempotency provides at-most-once application only during the current API process lifetime; this is not durable exactly-once processing.
- There is one API instance. No replica routing, replication protocol, partition simulation, or consistency guarantee is present.
