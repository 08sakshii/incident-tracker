import { useEffect, useRef, useState } from "react";

export default function IncidentFilters({ filters, onChange }) {
  const [searchText, setSearchText] = useState(filters.q || "");
  const debounceRef = useRef(null);

  // Keep local input in sync if parent resets filters (e.g. Clear).
  useEffect(() => {
    setSearchText(filters.q || "");
  }, [filters.q]);

  // Debounce the search input before notifying the parent.
  function handleSearchChange(e) {
    const value = e.target.value;
    setSearchText(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onChange({ ...filters, q: value });
    }, 400);
  }

  // Clear any pending debounce on unmount.
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function handleStatusChange(e) {
    onChange({ ...filters, status: e.target.value });
  }

  function handleSeverityChange(e) {
    onChange({ ...filters, severity: e.target.value });
  }

  function handleClear() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSearchText("");
    onChange({ status: "", severity: "", q: "" });
  }

  return (
    <div className="filters">
      <div className="filter-field">
        <label htmlFor="filter-status">Status</label>
        <select
          id="filter-status"
          value={filters.status || ""}
          onChange={handleStatusChange}>
          <option value="">All</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
        </select>
      </div>

      <div className="filter-field">
        <label htmlFor="filter-severity">Severity</label>
        <select
          id="filter-severity"
          value={filters.severity || ""}
          onChange={handleSeverityChange}>
          <option value="">All</option>
          <option value="P0">P0</option>
          <option value="P1">P1</option>
          <option value="P2">P2</option>
          <option value="P3">P3</option>
        </select>
      </div>

      <div className="filter-field filter-search">
        <label htmlFor="filter-search">Search title</label>
        <input
          id="filter-search"
          type="text"
          value={searchText}
          onChange={handleSearchChange}
          placeholder="Search incidents..."
        />
      </div>

      <button type="button" className="btn btn-secondary" onClick={handleClear}>
        Clear
      </button>
    </div>
  );
}
