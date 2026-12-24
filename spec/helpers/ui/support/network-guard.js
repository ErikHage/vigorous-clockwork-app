import { appUrl, serviceUrl } from '../setup/config';

// The only places the browser may reach. Anything else could be a live service, and the suite must
// never add or run schedules there
const allowedOrigins = new Set([appUrl, serviceUrl].map(url => new URL(url).origin));

// The app loads Roboto from Google Fonts. Answered empty, so the browser falls
// back to another font rather than reaching out
const fontHosts = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

/**
 * Keeps a browser context to the local app and service. Every other request
 * is aborted before it leaves the machine, and remembered. Routes set on a
 * page take precedence over these.
 *
 * Call `check()` when the context is done with: it throws, naming each
 * blocked request, so a test that strayed fails with the reason rather than
 * only the timeout that followed.
 */
export async function guardNetwork(context) {
    const blocked = [];

    await context.route('**/*', route => {
        const url = new URL(route.request().url());

        if (allowedOrigins.has(url.origin)) {
            return route.continue();
        }
        if (fontHosts.has(url.hostname)) {
            return route.fulfill({ status: 200, contentType: 'text/css', body: '' });
        }
        blocked.push(`${route.request().method()} ${url.href}`);
        return route.abort('blockedbyclient');
    });

    return {
        blocked,

        check() {
            if (blocked.length > 0) {
                throw new Error(`${describeBlocked(blocked)} ${wiringHint}`);
            }
        },
    };
}

export const describeBlocked = blocked => 'The browser tried to reach somewhere other than the local '
    + `app and service, and was stopped:\n  ${blocked.join('\n  ')}\n`;

export const wiringHint = 'The app under test must read from UI_SERVICE_URL. Run the suite against the dev server '
    + '(npm run dev), whose .env.development names the local service, not against a production build.';
