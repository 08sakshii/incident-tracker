import { formatDuration } from "../utils/format";

// Pull a count for a given status id from the stats.byStatus array.
function statusCount(byStatus, id) {
  const found = (byStatus || []).find((s) => s._id === id);
  return found ? found.count : 0;
}

export default function StatCards({ stats }) {
  const byStatus = stats?.byStatus || [];

  const cards = [
    { label: "Open", value: statusCount(byStatus, "open"), tone: "open" },
    {
      label: "Investigating",
      value: statusCount(byStatus, "investigating"),
      tone: "investigating",
    },
    {
      label: "Resolved",
      value: statusCount(byStatus, "resolved"),
      tone: "resolved",
    },
    {
      label: "Avg resolution time",
      value: formatDuration(stats?.avgResolutionMinutes),
      tone: "neutral",
    },
  ];

  return (
    <div className="stat-cards">
      {cards.map((c) => (
        <div key={c.label} className={`stat-card stat-${c.tone}`}>
          <div className="stat-value">{c.value}</div>
          <div className="stat-label">{c.label}</div>
        </div>
      ))}
    </div>
  );
}
