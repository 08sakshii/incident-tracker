import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getIncident,
  updateIncident,
  changeStatus,
  addNote,
  deleteIncident,
} from "../services/api";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import IncidentForm from "../components/IncidentForm";
import Timeline from "../components/Timeline";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";
import { formatDate } from "../utils/format";

const ALL_STATUSES = ["open", "investigating", "resolved"];
const STATUS_LABEL = {
  open: "Open",
  investigating: "Investigating",
  resolved: "Resolved",
};

export default function IncidentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [actionError, setActionError] = useState("");
  const [statusBusy, setStatusBusy] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const loadIncident = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      const data = await getIncident(id);
      setIncident(data);
    } catch (err) {
      const status = err.response?.status;
      if (status === 404) {
        setNotFound(true);
      } else {
        setError(err.response?.data?.message || "Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  async function handleStatusChange(nextStatus) {
    setActionError("");
    setStatusBusy(true);
    try {
      const updated = await changeStatus(id, nextStatus);
      setIncident(updated);
    } catch (err) {
      setActionError(err.response?.data?.message || "Something went wrong");
    } finally {
      setStatusBusy(false);
    }
  }

  async function handleUpdate(values) {
    setActionError("");
    const updated = await updateIncident(id, values);
    setIncident(updated);
    setEditMode(false);
  }

  async function handleAddNote(data) {
    const updated = await addNote(id, data);
    setIncident(updated);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this incident? This cannot be undone.")) return;
    setDeleteBusy(true);
    setActionError("");
    try {
      await deleteIncident(id);
      navigate("/");
    } catch (err) {
      setActionError(err.response?.data?.message || "Something went wrong");
      setDeleteBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="page">
        <Loader text="Loading incident..." />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="page">
        <div className="panel not-found-panel">
          <h2>Incident not found</h2>
          <p>The incident you're looking for doesn't exist or was deleted.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate("/")}>
            Back to incidents
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <ErrorMessage message={error} />
      </div>
    );
  }

  if (!incident) return null;

  const otherStatuses = ALL_STATUSES.filter((s) => s !== incident.status);

  return (
    <div className="page">
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{incident.title}</h1>
          <div className="detail-badges">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
          </div>
        </div>
        <div className="detail-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/")}>
            Back
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setEditMode((v) => !v)}
            disabled={deleteBusy}>
            {editMode ? "Cancel Edit" : "Edit"}
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleDelete}
            disabled={deleteBusy}>
            {deleteBusy ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>

      {actionError && <ErrorMessage message={actionError} />}

      {editMode ? (
        <div className="panel">
          <h2>Edit Incident</h2>
          <IncidentForm
            initialValues={{
              title: incident.title,
              service: incident.service,
              severity: incident.severity,
              description: incident.description || "",
              assignee: incident.assignee || "",
            }}
            onSubmit={handleUpdate}
            submitLabel="Save Changes"
          />
        </div>
      ) : (
        <div className="panel">
          <div className="detail-grid">
            <div className="detail-field">
              <span className="detail-label">Service</span>
              <span>{incident.service}</span>
            </div>
            <div className="detail-field">
              <span className="detail-label">Assignee</span>
              <span>{incident.assignee || "Unassigned"}</span>
            </div>
            <div className="detail-field">
              <span className="detail-label">Created</span>
              <span>{formatDate(incident.createdAt)}</span>
            </div>
            <div className="detail-field">
              <span className="detail-label">Updated</span>
              <span>{formatDate(incident.updatedAt)}</span>
            </div>
            <div className="detail-field">
              <span className="detail-label">Resolved</span>
              <span>
                {incident.resolvedAt ? formatDate(incident.resolvedAt) : "—"}
              </span>
            </div>
          </div>

          <div className="detail-description">
            <span className="detail-label">Description</span>
            <p>{incident.description || "No description provided."}</p>
          </div>
        </div>
      )}

      <div className="panel">
        <h2>Change Status</h2>
        <div className="status-buttons">
          {otherStatuses.map((s) => (
            <button
              key={s}
              type="button"
              className="btn btn-secondary"
              onClick={() => handleStatusChange(s)}
              disabled={statusBusy}>
              Mark as {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="panel">
        <h2>Timeline</h2>
        <Timeline
          notes={incident.timeline}
          onAdd={handleAddNote}
          disabled={deleteBusy}
        />
      </div>
    </div>
  );
}
