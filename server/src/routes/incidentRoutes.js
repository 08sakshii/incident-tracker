const express = require("express");
const router = express.Router();

const {
  createIncident,
  getIncidents,
  getIncidentById,
  updateIncident,
  changeStatus,
  addNote,
  deleteIncident,
  getStats,
} = require("../controllers/incidentController");

router.post("/", createIncident);
router.get("/", getIncidents);

// Must be before /:id so "stats" isn't treated as an id.
router.get("/stats", getStats);

router.get("/:id", getIncidentById);
router.put("/:id", updateIncident);
router.patch("/:id/status", changeStatus);
router.post("/:id/notes", addNote);
router.delete("/:id", deleteIncident);

module.exports = router;
