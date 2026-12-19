import { Link } from "react-router-dom";
import SeverityBadge from "./SeverityBadge";
import StatusBadge from "./StatusBadge";
import { formatDate } from "../utils/format";

export default function IncidentTable({ incidents }) {
  if (!incidents || incidents.length === 0) {
    return <div className="empty-state">No incidents found</div>;
  }

  return (
    <div className="table-wrap">
      <table className="incident-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Service</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr key={incident._id}>
              <td className="cell-title">
                <Link to={`/incidents/${incident._id}`}>{incident.title}</Link>
              </td>
              <td>{incident.service}</td>
              <td>
                <SeverityBadge severity={incident.severity} />
              </td>
              <td>
                <StatusBadge status={incident.status} />
              </td>
              <td>{incident.assignee || "Unassigned"}</td>
              <td>{formatDate(incident.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
