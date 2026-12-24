/** Where the suite finds the app and the service. The defaults are the local dev servers'. */

const withTrailingSlash = url => (url.endsWith('/') ? url : `${url}/`);
const withoutTrailingSlash = url => url.replace(/\/+$/, '');

// The suite adds, runs and deletes schedules, so it only ever runs against a service on this machine
const localHosts = ['localhost', '127.0.0.1', '[::1]'];

function localOnly(name, url) {
    if (!localHosts.includes(new URL(url).hostname)) {
        throw new Error(`${name} is ${url}, which isn't on this machine. The UI suite only runs `
            + `against a local app and service (${localHosts.join(', ')}).`);
    }
    return url;
}

// baseURL must end in a slash, or page.goto('dashboard') drops the app's base path
export const appUrl = localOnly('UI_APP_URL', withTrailingSlash(
    process.env.UI_APP_URL || 'http://localhost:5180/apps/vigorous-clockwork/'));

export const serviceUrl = localOnly('UI_SERVICE_URL', withoutTrailingSlash(
    process.env.UI_SERVICE_URL || 'http://localhost:8080/vigilant'));

/** An installed browser to use, such as `chrome` or `msedge`, rather than Playwright's own Chromium. */
export const browserChannel = process.env.UI_BROWSER_CHANNEL || undefined;

export const startHint = 'Start the app with npm run dev, and vigorous-clockwork-service as its README says, '
    + 'or point UI_APP_URL and UI_SERVICE_URL at running ones.';
