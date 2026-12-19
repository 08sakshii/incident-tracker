const STATUS_CLASS = {
  open: "badge badge-status-open",
  investigating: "badge badge-status-investigating",
  resolved: "badge badge-status-resolved",
};

const STATUS_LABEL = {
  open: "Open",
  investigating: "Investigating",
  resolved: "Resolved",
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASS[status] || "badge";
  return <span className={cls}>{STATUS_LABEL[status] || status || "N/A"}</span>;
}
