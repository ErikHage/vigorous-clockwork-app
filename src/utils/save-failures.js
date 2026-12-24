// The service's reason, for the refusals it explains: a 400 says which setting it refused and why,
// a 404 that the schedule is gone, and a 409 that it's already running
const explainedStatuses = [400, 404, 409];

/** Why an action failed: the service's reason when it gives one, or `fallback`. */
export function saveFailureMessage(err, fallback = "Couldn't save. Try again.") {
    const reason = err?.data?.response;
    return explainedStatuses.includes(err?.status) && reason ? reason : fallback;
}
