import { Link, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import IncidentDetail from "./pages/IncidentDetail";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <nav className="app-nav">
          <Link to="/" className="brand">
            Incident Tracker
          </Link>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/incidents/:id" element={<IncidentDetail />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </div>
  );
}
