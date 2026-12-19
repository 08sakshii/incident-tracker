import { useCallback, useEffect, useRef, useState } from "react";
import { getIncidents, getStats, createIncident } from "../services/api";
import StatCards from "../components/StatCards";
import IncidentFilters from "../components/IncidentFilters";
import IncidentTable from "../components/IncidentTable";
import IncidentForm from "../components/IncidentForm";
import Loader from "../components/Loader";
import ErrorMessage from "../components/ErrorMessage";

export default function Home() {
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [filters, setFilters] = useState({ status: "", severity: "", q: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState("");

  // Track the latest request so stale responses are ignored (race condition guard).
  const requestIdRef = useRef(0);

  const loadIncidents = useCallback(async (currentFilters) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError("");
    try {
      const data = await getIncidents(currentFilters);
      if (requestId !== requestIdRef.current) return; // stale
      setIncidents(data);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (err) {
      console.error(
        "Stats fetch failed:",
        err.response?.data?.message || err.message,
      );
    }
  }, []);

  // Refetch whenever filters change.
  useEffect(() => {
    loadIncidents(filters);
  }, [filters, loadIncidents]);

  // Initial stats load.
  useEffect(() => {
    loadStats();
  }, [loadStats]);

  async function handleCreated(data) {
    setFormError("");
    const created = await createIncident(data);
    setShowForm(false);
    await Promise.all([loadIncidents(filters), loadStats()]);
    // Optimistic prepend so the new incident appears even if a stale list fetch wins the race.
    setIncidents((prev) =>
      prev.some((i) => i._id === created._id) ? prev : [created, ...prev],
    );
  }

  return (
    <div className="page">
      <StatCards stats={stats} />

      <div className="toolbar">
        <IncidentFilters filters={filters} onChange={setFilters} />
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Close" : "New Incident"}
        </button>
      </div>

      {showForm && (
        <div className="panel">
          <div className="panel-header">
            <h2>New Incident</h2>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowForm(false)}>
              Back
            </button>
          </div>
          {formError && <ErrorMessage message={formError} />}
          <IncidentForm
            onCreated={async (data) => {
              try {
                await handleCreated(data);
              } catch (err) {
                setFormError(
                  err.response?.data?.message || "Something went wrong",
                );
                throw err;
              }
            }}
          />
        </div>
      )}

      <div className="panel">
        <h2>Incidents</h2>
        {loading ? (
          <Loader text="Loading incidents..." />
        ) : error ? (
          <ErrorMessage message={error} />
        ) : (
          <IncidentTable incidents={incidents} />
        )}
      </div>
    </div>
  );
}
