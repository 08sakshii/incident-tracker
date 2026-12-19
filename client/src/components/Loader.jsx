export default function Loader({ text = "Loading..." }) {
  return (
    <div className="loader">
      <span className="loader-spinner" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
