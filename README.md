# vigorous-clockwork-app

Shows and controls [vigorous-clockwork-service](https://github.com/ErikHage/vigorous-clockwork-service):

- **Dashboard**: how many messages are waiting, the next runs, the recent failures, and the totals since the
  service started.
- **Schedules**: repeating ones, one-offs, and ones that run after another. Add, edit, duplicate, pause, run
  now, stop and delete, or pause everything at once. The form asks for what the chosen action needs, such as
  the message to queue, or the address to call and the answer to expect. The service calls only the sites that
  its own configuration allows. How often one repeats is picked in plain choices, such as every week on some days, or
  typed as a cron. The form shows the next runs, up to five, and takes a time limit and retries. The service keeps
  schedules in memory, so a restart loses them.
- **Runs**: the last 200 finished runs, by schedule and by result, with what each did, how many
  attempts it took, and why it failed.
- **Queue**: what is waiting, the last 200 messages finished with, and those that failed for good, with their
  content. Send a message, cancel a waiting one, resend a failed one, corrected if need be, or discard it, and
  pause the queue.

Each page refreshes every five seconds while its tab is visible.

**There is no sign-on yet, on the app or the service, so run both only on your own machine.**
[FUTURE_WORK.md](FUTURE_WORK.md) says what is left before it can go live.

## Running it

Start vigorous-clockwork-service on port 8080 as its README says, then:

```bash
npm install
npm run dev
```

The app is at <http://localhost:5180/apps/vigorous-clockwork/>. The service allows that address, and no
other, unless its `CORS_ORIGINS` says otherwise, so the port is fixed.

`npm install` needs no npm login: the component library is a local build, in `vendor/`.

## Tests

```bash
npm run lint
npm run test:unit
npm run test:ui
```

The last drives the running app in a browser, against the running service:
[spec/ui/README.md](spec/ui/README.md).

## The image

`docker build -t ehage/vigorous-clockwork-app .` serves the built app with nginx on 8080. CI builds it on
every pull request and push to `master`, and doesn't publish it (`.github/workflows/docker-image.yml`).
