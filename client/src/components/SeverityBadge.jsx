const SEVERITY_CLASS = {
  P0: "badge badge-sev-p0",
  P1: "badge badge-sev-p1",
  P2: "badge badge-sev-p2",
  P3: "badge badge-sev-p3",
};

export default function SeverityBadge({ severity }) {
  const cls = SEVERITY_CLASS[severity] || "badge badge-sev-p3";
  return <span className={cls}>{severity || "N/A"}</span>;
}
