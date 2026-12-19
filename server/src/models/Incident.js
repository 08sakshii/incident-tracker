const mongoose = require("mongoose");

const SEVERITIES = ["P0", "P1", "P2", "P3"];
const STATUSES = ["open", "investigating", "resolved"];

const noteSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: [true, "Timeline note message is required"],
      trim: true,
    },
    author: {
      type: String,
      default: "unknown",
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: [120, "Title must be at most 120 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Description must be at most 2000 characters"],
    },
    service: {
      type: String,
      required: [true, "Service is required"],
      trim: true,
      maxlength: [60, "Service must be at most 60 characters"],
    },
    severity: {
      type: String,
      enum: {
        values: SEVERITIES,
        message: "Severity must be one of: P0, P1, P2, P3",
      },
      required: [true, "Severity is required"],
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: "Status must be one of: open, investigating, resolved",
      },
      default: "open",
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [60, "Assignee must be at most 60 characters"],
    },
    resolvedAt: {
      type: Date,
    },
    timeline: [noteSchema],
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ createdAt: -1 });

incidentSchema.pre("save", function (next) {
  if (this.status === "resolved") {
    this.resolvedAt = this.resolvedAt ?? new Date();
  } else {
    this.resolvedAt = undefined;
  }
  next();
});

module.exports = { Incident: mongoose.model("Incident", incidentSchema), SEVERITIES, STATUSES };
