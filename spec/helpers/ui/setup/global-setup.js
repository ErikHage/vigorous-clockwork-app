import { chromium } from '@playwright/test';

import { appUrl, browserChannel, serviceUrl, startHint } from './config';
import { describeBlocked, guardNetwork, wiringHint } from '../support/network-guard';
import { checkForResidue } from '../support/residue';
import { getQueue, getScheduler, listActions, probeApp } from '../support/service-client';
import { status } from '../support/status-codes';

/**
 * Preflight: checks the service and the app once, before any test runs, and turns each way the
 * suite can be misconfigured into a message naming the fix. The suite never starts anything.
 *
 * It returns the run's teardown, the residue check, so a failed preflight isn't followed by a
 * second message.
 */
export default async function globalSetup() {
    const service = await listActions();
    if (service.error || service.status !== status.ok || !Array.isArray(service.body.actions)) {
        throw new Error(`vigorous-clockwork-service is not answering at ${serviceUrl}/actions `
            + `(${service.error ?? `status ${service.status}`}). ${startHint}`);
    }

    // Every test of what runs next would fail, and none would say why
    if ((await getScheduler()).body?.paused) {
        throw new Error('Everything is paused on the service. Press Resume all on the Schedules page, then run the suite again.');
    }

    if ((await getQueue()).body?.paused) {
        throw new Error('The queue is paused on the service. Press Resume queue on the Queue page, then run the suite again.');
    }

    const app = await probeApp(appUrl);
    if (app.error || app.status !== status.ok) {
        throw new Error(`the app is not answering at ${appUrl} (${app.error ?? `status ${app.status}`}). ${startHint}`);
    }

    await checkAppReadsFromTheService();

    return checkForResidue;
}

/**
 * The checks above reach the service the suite was told about; the app in the browser calls the
 * one it was built with. So open a page, and check where it reads from. The network guard stops it
 * before it leaves this machine.
 */
async function checkAppReadsFromTheService() {
    const browser = await chromium.launch({ channel: browserChannel });

    try {
        const context = await browser.newContext();
        const guard = await guardNetwork(context);
        const page = await context.newPage();
        const asked = page.waitForRequest(request => ['xhr', 'fetch'].includes(request.resourceType())
            && new URL(request.url()).pathname.endsWith('/scheduled-tasks'), { timeout: 30_000 }).catch(() => undefined);

        await page.goto(`${appUrl}dashboard/schedules`);
        const request = await asked;

        if (guard.blocked.length > 0) {
            throw new Error(`${describeBlocked(guard.blocked)}${wiringHint}`);
        }
        if (!request) {
            throw new Error(`the page at ${appUrl}dashboard/schedules never asked for the schedules. `
                + 'Is UI_APP_URL vigorous-clockwork-app?');
        }
        if (request.url() !== `${serviceUrl}/scheduled-tasks`) {
            throw new Error(`the app reads the schedules from ${request.url()}, not from ${serviceUrl}. ${wiringHint}`);
        }
        const answer = await request.response();
        if (!answer || request.failure()) {
            throw new Error(`the browser couldn't read the service's answer. Add ${new URL(appUrl).origin} to the `
                + "service's CORS_ORIGINS, and restart it.");
        }
        if (answer.status() !== status.ok) {
            throw new Error(`the service answered the app ${answer.status()}. If that's a 403, add `
                + `${new URL(appUrl).origin} to its CORS_ORIGINS, and restart it.`);
        }
    } finally {
        await browser.close();
    }
}
