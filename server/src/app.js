const express = require("express");
const cors = require("cors");
const incidentRoutes = require("./routes/incidentRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());
app.set("query parser", "simple");

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/incidents", incidentRoutes);
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});
app.use(errorHandler);

module.exports = app;
