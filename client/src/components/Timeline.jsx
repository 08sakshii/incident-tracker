import { useState } from "react";
import { formatDate } from "../utils/format";

export default function Timeline({ notes = [], onAdd, disabled = false }) {
  const [message, setMessage] = useState("");
  const [author, setAuthor] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!message.trim()) {
      setError("Message is required");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await onAdd({
        message: message.trim(),
        author: author.trim() || undefined,
      });
      setMessage("");
      setAuthor("");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="timeline">
      {notes.length === 0 ? (
        <p className="timeline-empty">No timeline notes yet.</p>
      ) : (
        <ul className="timeline-list">
          {notes.map((note, idx) => (
            <li key={`${note.createdAt}-${idx}`} className="timeline-item">
              <div className="timeline-meta">
                <span className="timeline-author">
                  {!note.author || note.author === "unknown"
                    ? "System"
                    : note.author}
                </span>
                <span className="timeline-date">
                  {formatDate(note.createdAt)}
                </span>
              </div>
              <div className="timeline-message">{note.message}</div>
            </li>
          ))}
        </ul>
      )}

      <form className="timeline-form" onSubmit={handleSubmit}>
        {error && <div className="field-error">{error}</div>}
        <div className="form-row">
          <div className="form-field timeline-message-field">
            <label htmlFor="note-message">Add note</label>
            <input
              id="note-message"
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="What's the latest?"
              disabled={disabled || submitting}
            />
          </div>
          <div className="form-field timeline-author-field">
            <label htmlFor="note-author">Author</label>
            <input
              id="note-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Optional"
              disabled={disabled || submitting}
            />
          </div>
        </div>
        <button
          type="submit"
          className="btn btn-primary"
          disabled={disabled || submitting}>
          {submitting ? "Adding..." : "Add Note"}
        </button>
      </form>
    </div>
  );
}
