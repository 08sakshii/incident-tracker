const { Incident, SEVERITIES, STATUSES } = require("../models/Incident");

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ALLOWED_TRANSITIONS = {
  open: ["investigating", "resolved"],
  investigating: ["open", "resolved"],
  resolved: ["open"],
};

exports.createIncident = async (req, res, next) => {
  try {
    const { title, description, service, severity, assignee } = req.body;
    const incident = await Incident.create({
      title,
      description,
      service,
      severity,
      assignee,
    });
    res.status(201).json(incident);
  } catch (err) {
    next(err);
  }
};

exports.getIncidents = async (req, res, next) => {
  try {
    const allowedKeys = new Set(["status", "severity", "q"]);

    // Reject any unknown query key (e.g. literal "status[$ne]" from bracket syntax)
    // and any non-string value (nested object operators).
    for (const [key, value] of Object.entries(req.query)) {
      if (!allowedKeys.has(key) || typeof value !== "string") {
        return res
          .status(400)
          .json({ message: `Invalid query parameter: ${key}` });
      }
    }

    const { status, severity, q } = req.query;
    const filter = {};

    if (status) {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid status filter" });
      }
      filter.status = status;
    }
    if (severity) {
      if (!SEVERITIES.includes(severity)) {
        return res.status(400).json({ message: "Invalid severity filter" });
      }
      filter.severity = severity;
    }
    if (q) {
      filter.title = { $regex: escapeRegex(q), $options: "i" };
    }

    const incidents = await Incident.find(filter).sort({ createdAt: -1 });
    res.json(incidents);
  } catch (err) {
    next(err);
  }
};

exports.getIncidentById = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ message: "Incident not found" });
    }
    res.json(incident);
  } catch (err) {
    next(err);
  }
};

exports.updateIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident)
      return res.status(404).json({ message: "Incident not found" });

    const { title, description, service, severity, assignee } = req.body;
    if (title !== undefined) incident.title = title;
    if (description !== undefined) incident.description = description;
    if (service !== undefined) incident.service = service;
    if (severity !== undefined) incident.severity = severity;
    if (assignee !== undefined) incident.assignee = assignee;

    await incident.save();
    res.json(incident);
  } catch (err) {
    next(err);
  }
};

exports.changeStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const incident = await Incident.findById(req.params.id);
    if (!incident)
      return res.status(404).json({ message: "Incident not found" });

    if (!ALLOWED_TRANSITIONS[incident.status].includes(status)) {
      return res.status(400).json({
        message: `Cannot change status from ${incident.status} to ${status}`,
      });
    }
    incident.status = status;
    await incident.save(); // save() so the resolvedAt hook runs
    res.json(incident);
  } catch (err) {
    next(err);
  }
};

exports.addNote = async (req, res, next) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident)
      return res.status(404).json({ message: "Incident not found" });

    incident.timeline.push({
      message: req.body.message,
      author: req.body.author,
    });
    await incident.save();
    res.status(201).json(incident);
  } catch (err) {
    next(err);
  }
};

exports.deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident)
      return res.status(404).json({ message: "Incident not found" });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

exports.getStats = async (req, res, next) => {
  try {
    const [byStatus, bySeverity, resolved] = await Promise.all([
      Incident.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Incident.aggregate([
        { $group: { _id: "$severity", count: { $sum: 1 } } },
      ]),
      Incident.aggregate([
        { $match: { status: "resolved", resolvedAt: { $ne: null } } },
        {
          $group: {
            _id: null,
            avgMs: { $avg: { $subtract: ["$resolvedAt", "$createdAt"] } },
          },
        },
      ]),
    ]);
    res.json({
      byStatus,
      bySeverity,
      avgResolutionMinutes: resolved[0]
        ? Math.round(resolved[0].avgMs / 60000)
        : null,
    });
  } catch (err) {
    next(err);
  }
};
