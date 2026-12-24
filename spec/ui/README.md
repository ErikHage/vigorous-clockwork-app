# UI tests

Playwright tests that drive the app in a real browser, against a running app and a running vigorous-clockwork-service. Specs read as prose: they call page objects with `"name: value"` strings, and drivers underneath own every locator and assertion.

## Rules

1. **Specs are prose.** A spec's only import is `ui-test`. Its steps take `"name: value"` strings and nothing else.
2. **Assertions and locators live in the drivers.** Page objects have neither.
3. **Only `drivers/assertions.js` imports `expect`. Only `support/service-client.js` calls `fetch`.**
4. **Nothing imports from `src/`.** A driver re-states any rule it checks, so a change in the app breaks a test instead of silently agreeing with it.
5. **Tests run one at a time by default, but must also pass with `--workers` above 1.** The exception is a test tagged `@alone`, which changes what every other test sees, such as by pausing every schedule or the queue. It is skipped unless there is one worker.

## Running them

The suite never starts anything. Start vigorous-clockwork-service on 8080, as its README says, and this app with `npm run dev`. Then:

```bash
npm run test:ui
```

It uses Playwright's own Chromium (`npx playwright install chromium`), or an installed browser if `UI_BROWSER_CHANNEL` names one: `UI_BROWSER_CHANNEL=chrome npm run test:ui`.

Before each commit, also run `npx playwright test --workers=4 --repeat-each=3`.

`UI_APP_URL` (default `http://localhost:5180/apps/vigorous-clockwork/`) and `UI_SERVICE_URL` (default `http://localhost:8080/vigilant`) point it elsewhere on this machine.

A preflight checks that the service and the app answer, and that the app reads from `UI_SERVICE_URL` and is allowed to, and that neither the schedules nor the queue are paused. If not, the run stops with one message naming the fix.

### Safety

The suite adds, runs and deletes schedules, and sends messages, so it must never reach a live service:

1. **Local URLs only.** `setup/config.js` refuses any other host.
2. **The preflight checks where the app reads from.** The app calls the service it was built with, not the one in the config.
3. **Every browser context reaches only the local app and service.** `support/network-guard.js` aborts any other request, and fails the test that made it. Google Fonts requests are answered empty.

## How it hangs together

```
spec/ui/*.spec.js                what the app should do, in "name: value" strings
   |
helpers/ui/ui-test.js            the one import: Playwright's test, with a fixture per page object
   |
helpers/ui/pages/*.js            a page and the actions on it; parses the strings and delegates
   |
helpers/ui/drivers/*-driver.js   locators and every assertion, as typed methods
   |
helpers/ui/drivers/assertions.js the only importer of expect
```

**`clockwork`** isn't a page. It arranges what a test isn't about, straight through the service: `clockwork.hasSchedule(...)`, `hasRunSchedule`, `hasOneOffDueSoon`, `hasProcessedMessage`, `hasFailedMessage` and `hasMessageToRetry`. The service handles a message as soon as it arrives, so the last one sends one that fails, which then waits ten seconds to be tried again, and a spec checks it at once.

## Names

`schedule: nightly` is an alias. The real name is `ui-nightly-<8 hex>`, unique to the test. A schedule the spec gives no cron runs once a year, so it never comes due during a test.

The app has no sign-on, so no step names a caller.

## Cleanup

When a test ends, its schedules are deleted, its messages are taken off the queue and the failed list, and a pause is ended. After the run, any schedule with one of the suite's names fails it. The service can't forget runs or messages, so the suite's stay in its lists until 200 newer ones replace them, or it restarts.

The Schedules page shows 25 rows, oldest first. With 25 or more schedules of your own, the suite can't see its own.

## Adding a test

1. Write the spec first, in the steps you wish existed.
2. Add the step to the page object. Declare its parameters with `parseDslArgs` (`parseDslArgs(args, {})` for none), then delegate to the driver.
3. Add the driver method, with its locators and assertions. A new kind of check becomes a primitive in `assertions.js`.
4. Run it. A misspelled parameter fails only at runtime.
5. Check the layering:
   ```bash
   grep -rnE --include=*.js "\bexpect\(|import \{[^}]*\bexpect\b" spec/ui spec/helpers/ui   # assertions.js only
   grep -rn --include=*.js "getBy\|locator(" spec/ui spec/helpers/ui/pages                  # nothing
   grep -rn --include=*.js "^import" spec/ui                                                # ui-test only
   grep -rn --include=*.js "fetch(" spec/ui spec/helpers/ui                                 # service-client only
   grep -rn --include=*.js "from '@/\|/src/" spec/ui spec/helpers/ui                        # nothing
   ```
