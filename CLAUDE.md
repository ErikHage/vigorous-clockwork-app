# vigorous-clockwork-app

- Work on a branch, never directly on `master`. `master` moves only by fast-forward, when the
  user asks.
- vigorous-clockwork-service is the backend. Its `README.md` describes the API.
- venerable-chronicle-app is the reference for this app's shell, dependency versions, Dockerfile and
  CI. Keep shared dependencies at the same versions as it, and follow its patterns unless this repo
  says why it differs.
- Build screens as feral-vue-components' `USAGE.md` says: only `Fr*` components, and no CSS.
- There is no sign-on yet, so nothing here is deployed. `FUTURE_WORK.md` lists what comes first.

## Local only

- Run the app and both suites against the dev server (`npm run dev`, port 5180) and a local service.
- `npm run build` is safe to run. Never serve the built app, open it, or point a test at it.
- Send requests only to `localhost`. Nothing goes to `theferalrooster.com`: no `curl`, no scripts, no
  tests. The UI suite guards against it (`spec/ui/README.md`, "Safety"). Keep those guards as strong
  as they are.

## Tests

- Unit tests (`npm run test:unit`) are vitest with jsdom, under `spec/unit/`.
- The UI suite (`npm run test:ui`) follows the `dsl-tests` skill, and `spec/ui/README.md`.
