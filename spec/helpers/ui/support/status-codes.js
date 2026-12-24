/**
 * The service's status codes the suite relies on, re-declared rather than imported, so a changed
 * code breaks a test instead of silently agreeing with it.
 */
export const status = {
    ok: 200,
    created: 201,
    accepted: 202,
    noContent: 204,
    notFound: 404,
    conflict: 409,
};
