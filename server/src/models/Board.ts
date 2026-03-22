import mongoose, { Document, Schema } from "mongoose";

export interface IColumn {
  id: string;
  title: string;
  color: string;
}

export interface IBoard extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  columns: IColumn[];
  owner: mongoose.Types.ObjectId;
  members: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const DEFAULT_COLUMNS: IColumn[] = [
  { id: "backlog", title: "Backlog", color: "#6b7280" },
  { id: "todo", title: "To Do", color: "#3b82f6" },
  { id: "in-progress", title: "In Progress", color: "#f59e0b" },
  { id: "review", title: "Review", color: "#8b5cf6" },
  { id: "done", title: "Done", color: "#10b981" },
];

const columnSchema = new Schema<IColumn>(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    color: { type: String, required: true },
  },
  { _id: false }
);

const boardSchema = new Schema<IBoard>(
  {
    title: {
      type: String,
      required: [true, "Board title is required"],
      trim: true,
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    description: {
      type: String,
      default: "",
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    columns: {
      type: [columnSchema],
      default: DEFAULT_COLUMNS,
    },
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    members: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true }
);

// Owner is always included when querying members
boardSchema.pre("find", function () {
  this.populate("owner", "name email avatarColor");
  this.populate("members", "name email avatarColor");
});

boardSchema.pre("findOne", function () {
  this.populate("owner", "name email avatarColor");
  this.populate("members", "name email avatarColor");
});

export default mongoose.model<IBoard>("Board", boardSchema);
