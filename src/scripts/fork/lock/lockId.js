// The lock of a budget is a document of its own (see budgetLock.js):
// "b_<budget id>_forklock".

const LOCK_SUFFIX = "_forklock";

export const lockId = (budgetId) => `b_${budgetId}${LOCK_SUFFIX}`;
export const isLockId = (id) => id.startsWith("b_") && id.endsWith(LOCK_SUFFIX);
export const lockBudgetId = (id) => id.slice(2, -LOCK_SUFFIX.length);
