/** Session payload key — each browser stores its own row id here. */
export const ACTIVE_SESSION_ID_KEY = 'active_session_id'

/** Revoked session rows older than this are deleted during cleanup. */
export const REVOKED_SESSION_RETENTION_DAYS = 30

/** Minimum interval between last_active_at writes during background requests. */
export const SESSION_TOUCH_INTERVAL_MINUTES = 1
