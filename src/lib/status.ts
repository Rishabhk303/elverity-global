export const statuses = ["pending_verification", "under_review", "approved", "rejected", "preparing", "dispatched", "delivered"] as const;
export type Status = (typeof statuses)[number];
export type Role = "admin" | "reviewer";

export const statusLabels: Record<Status, string> = {
  pending_verification: "Pending Verification",
  under_review: "Under Review",
  approved: "Approved",
  rejected: "Rejected",
  preparing: "Preparing Sample Box",
  dispatched: "Dispatched",
  delivered: "Delivered",
};

const next: Record<Status, Status[]> = {
  pending_verification: ["under_review", "approved", "rejected"],
  under_review: ["approved", "rejected", "pending_verification"],
  approved: ["preparing", "under_review", "rejected"],
  rejected: ["under_review"],
  preparing: ["dispatched", "approved"],
  dispatched: ["delivered", "preparing"],
  delivered: ["dispatched"],
};

/** Statuses in which the business holds its one complimentary box. */
export const holdsBox: Status[] = ["approved", "preparing", "dispatched", "delivered"];
const triage: Status[] = ["pending_verification", "under_review"];

/** Reviewers can move requests between the two review states; everything else needs an admin. */
export function allowedTransitions(from: Status, role: Role): Status[] {
  if (role === "admin") return next[from];
  return triage.includes(from) ? next[from].filter((s) => triage.includes(s)) : [];
}

export const checkLabels = {
  company: "Company name matches a real, operating business",
  website: "Website is genuine and belongs to the company",
  address: "Delivery address is a valid business address",
} as const;
export type Check = keyof typeof checkLabels;
export const allChecks = Object.keys(checkLabels) as Check[];
