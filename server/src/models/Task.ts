import mongoose, { Document, Schema } from "mongoose";

export type Priority = "low" | "medium" | "high" | "urgent";

export interface ITask extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  column: string;
  position: number;
  priority: Priority;
  board: mongoose.Types.ObjectId;
  assignee: mongoose.Types.ObjectId | null;
  creator: mongoose.Types.ObjectId;
  labels: string[];
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      default: "",
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    column: {
      type: String,
      required: true,
      default: "todo",
    },
    position: {
      type: Number,
      required: true,
      default: 0,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    board: {
      type: Schema.Types.ObjectId,
      ref: "Board",
      required: true,
      index: true,
    },
    assignee: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    creator: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    labels: {
      type: [String],
      default: [],
    },
    dueDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

taskSchema.index({ board: 1, column: 1, position: 1 });

taskSchema.pre("find", function () {
  this.populate("assignee", "name email avatarColor");
  this.populate("creator", "name email avatarColor");
});

taskSchema.pre("findOne", function () {
  this.populate("assignee", "name email avatarColor");
  this.populate("creator", "name email avatarColor");
});

export default mongoose.model<ITask>("Task", taskSchema);
