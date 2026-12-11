// Approval action labels and target-generation rules (must match the backend exactly).
export const ACTION_LABEL = {
  create_admin: "Create an admin",
  make_admin: "Promote user to admin",
  remove_admin: "Remove admin role",
  block_admin: "Block / unblock an admin",
  delete_admin: "Delete an admin",
  kill_switch: "Activate the kill switch"
};

export const KILL_ALL = ["submissions", "apiKeys", "users", "admins", "media", "database", "code"];

// Backend's normalizeTargets: "everything" = all, then sort
export function normalizeKillTargets(targets) {
  const clean = [...new Set(targets)];
  const expanded = clean.includes("everything") ? KILL_ALL : clean;
  return [...expanded].sort();
}

export const killTargetString = targets => normalizeKillTargets(targets).join(",");

// Find an approved and still unexpired approval
export function findUsable(list, action, target) {
  const now = Date.now();
  return (list || []).find(
    a => a.action === action && String(a.target) === String(target) && a.status === "approved" && !a.expired && new Date(a.expiresAt).getTime() > now
  );
}
