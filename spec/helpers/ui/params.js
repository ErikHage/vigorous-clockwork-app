import { optional, required } from '@feral-auth/ts-simple-dsl';

/** Parameter declarations shared across the page objects, so each asks the same question with the same word. */

/** A schedule's or a message's alias, as the spec names it. */
export const alias = () => required();

/** What a schedule runs. */
export const action = () => required().allowedValues('LOG_HEARTBEAT', 'QUEUE_MESSAGE', 'TEST_FAIL', 'TEST_SLOW');

/** A cron expression. Left out, once a year, so it never comes due during a test. */
export const YEARLY = '0 0 1 1 *';
export const cron = () => optional();

export const result = () => required().allowedValues('succeeded', 'failed', 'stopped');
