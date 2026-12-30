import { type Status, statusLabels } from "@/lib/status";
const look: Record<Status, string> = {
  pending_verification: "bg-cream", under_review: "bg-mist", approved: "bg-sage", rejected: "bg-danger/10 text-danger",
  preparing: "bg-sage", dispatched: "bg-ink text-white", delivered: "bg-white border-ink/40",
};
export const StatusBadge = ({ status }: { status: Status }) => <span className={`inline-block rounded-full border border-transparent px-3 py-1 text-sm font-semibold whitespace-nowrap ${look[status]}`}>{statusLabels[status]}</span>;
