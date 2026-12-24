// The service's reason, for the refusals it explains: a 400 says which setting it refused and why,
// a 404 that the schedule or message is gone, a 409 that it isn't in a state for that, such as already
// running, and a 503 that the queue is full
const explainedStatuses = [400, 404, 409, 503];

/** Why an action failed: the service's reason when it gives one, or `fallback`. */
export function saveFailureMessage(err, fallback = "Couldn't save. Try again.") {
    const reason = err?.data?.response;
    return explainedStatuses.includes(err?.status) && reason ? reason : fallback;
}
