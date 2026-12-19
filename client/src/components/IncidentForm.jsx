import { useEffect, useState } from "react";

const EMPTY = {
  title: "",
  service: "",
  severity: "P2",
  description: "",
  assignee: "",
};

// Validate fields against the backend's documented limits.
function validate(values) {
  const errors = {};
  if (!values.title.trim()) errors.title = "Title is required";
  else if (values.title.length > 120)
    errors.title = "Title must be 120 characters or fewer";

  if (!values.service.trim()) errors.service = "Service is required";
  else if (values.service.length > 60)
    errors.service = "Service must be 60 characters or fewer";

  if (!values.severity) errors.severity = "Severity is required";

  if (values.description && values.description.length > 2000) {
    errors.description = "Description must be 2000 characters or fewer";
  }
  if (values.assignee && values.assignee.length > 60) {
    errors.assignee = "Assignee must be 60 characters or fewer";
  }
  return errors;
}

export default function IncidentForm({
  initialValues,
  onSubmit,
  onCreated,
  submitLabel = "Create Incident",
}) {
  const [values, setValues] = useState({ ...EMPTY, ...(initialValues || {}) });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // If editing a different record, refresh the form values.
  useEffect(() => {
    setValues({ ...EMPTY, ...(initialValues || {}) });
    setErrors({});
    setServerError("");
  }, [initialValues]);

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setServerError("");
    try {
      // When used for editing, hand off to the onSubmit prop.
      if (onSubmit) {
        await onSubmit(values);
      } else {
        await onCreated?.(values);
        setValues({ ...EMPTY });
      }
    } catch (err) {
      setServerError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="incident-form" onSubmit={handleSubmit} noValidate>
      {serverError && <div className="form-server-error">{serverError}</div>}

      <div className="form-row">
        <div className="form-field">
          <label htmlFor="inc-title">Title *</label>
          <input
            id="inc-title"
            name="title"
            type="text"
            value={values.title}
            onChange={handleChange}
            maxLength={120}
            placeholder="Short summary"
          />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="inc-service">Service *</label>
          <input
            id="inc-service"
            name="service"
            type="text"
            value={values.service}
            onChange={handleChange}
            maxLength={60}
            placeholder="e.g. payments-api"
          />
          {errors.service && (
            <span className="field-error">{errors.service}</span>
          )}
        </div>
      </div>

      <div className="form-row">
        <div className="form-field">
          <label htmlFor="inc-severity">Severity *</label>
          <select
            id="inc-severity"
            name="severity"
            value={values.severity}
            onChange={handleChange}>
            <option value="P0">P0</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
          </select>
          {errors.severity && (
            <span className="field-error">{errors.severity}</span>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="inc-assignee">Assignee</label>
          <input
            id="inc-assignee"
            name="assignee"
            type="text"
            value={values.assignee}
            onChange={handleChange}
            maxLength={60}
            placeholder="Optional"
          />
          {errors.assignee && (
            <span className="field-error">{errors.assignee}</span>
          )}
        </div>
      </div>

      <div className="form-field">
        <label htmlFor="inc-description">Description</label>
        <textarea
          id="inc-description"
          name="description"
          value={values.description}
          onChange={handleChange}
          maxLength={2000}
          rows={4}
          placeholder="What happened?"
        />
        {errors.description && (
          <span className="field-error">{errors.description}</span>
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
