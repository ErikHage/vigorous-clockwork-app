# Future work

## Once back on the desktop, with npm access

- **Migrate the UI to use feral-vue-components from npm.** Today it is a local build of 1.6.0,
  committed at `vendor/feral-auth-vue-components-1.6.0.tgz`, because installing the private package
  needs an npm login. To migrate: `npm install @feral-auth/vue-components@1.6.0`, delete `vendor/`,
  and take the npm token through the Dockerfile and the workflow as venerable-chronicle-app does.
- **Authenticate with feral-authentication, like vigilant harvest and venerable chronicle.**
  - The app: sign-on with `@feral-auth/pkce-client`, the login, landing and callback pages, the
    route guard on `/dashboard`, the user menu, and the token on each call in
    `src/api/clockwork-api.js`. venerable-chronicle-app has all of it to copy.
  - The service: feral's tokens for users, and client credentials for calls from other services.
    Until then every one of its endpoints is open.
- **Record who changed each schedule,** and who ran one by hand. It needs the authentication above.
- **Move the mascot to the login page,** once there is one, as in the other feral apps. It is on the
  dashboard until then.

## Before it goes live

Neither the app nor the service is deployed, on purpose, until both have the authentication above.
Queue messages are shown in full, so nobody signed out may reach them. Then:

- Add the live site to the service's `CORS_ORIGINS`, even though the app is on the same site: a
  browser sends its origin with every change it makes, and the service refuses one it doesn't list.
- Decide the service's path on the live site. `.env.production` guesses `/vigilant`.
- Turn image publishing back on, in this repo's `docker-image.yml` and the service's `ci.yml`. Each
  says how, at the top.
- Add the app to the `scripts` repo's compose file. In its clockwork env file, remove
  `VIGILANT_API_KEY` and `VIGILANT_API_ALLOWEDSERVICES`, which the service no longer reads.
