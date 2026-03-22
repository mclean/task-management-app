import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface Task {
  _id: string;
  title: string;
  description: string;
  priority: "low" | "medium" | "high" | "urgent";
  assignee: { _id: string; name: string; avatarColor: string } | null;
  labels: string[];
  dueDate: string | null;
}

interface TaskCardProps {
  task: Task;
  isDragOverlay?: boolean;
  onDelete?: () => void;
}

const PRIORITY_CONFIG = {
  low: { label: "Low", dotClass: "bg-priority-low" },
  medium: { label: "Med", dotClass: "bg-priority-medium" },
  high: { label: "High", dotClass: "bg-priority-high" },
  urgent: { label: "Urgent", dotClass: "bg-priority-urgent" },
};

const LABEL_COLORS: Record<string, string> = {
  bug: "bg-red-500/20 text-red-400",
  feature: "bg-green-500/20 text-green-400",
  improvement: "bg-blue-500/20 text-blue-400",
  docs: "bg-yellow-500/20 text-yellow-400",
  design: "bg-purple-500/20 text-purple-400",
};

function formatDueDate(dateStr: string): { text: string; isOverdue: boolean } {
  const due = new Date(dateStr);
  const now = new Date();
  const diff = due.getTime() - now.getTime();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

  if (days < 0) return { text: `${Math.abs(days)}d overdue`, isOverdue: true };
  if (days === 0) return { text: "Due today", isOverdue: false };
  if (days === 1) return { text: "Due tomorrow", isOverdue: false };
  if (days <= 7) return { text: `${days}d left`, isOverdue: false };

  return {
    text: due.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    isOverdue: false,
  };
}

export default function TaskCard({ task, isDragOverlay, onDelete }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const priority = PRIORITY_CONFIG[task.priority];

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`
        group bg-board-card border border-board-border rounded-lg p-3 cursor-grab
        hover:border-board-hover hover:bg-board-hover/50 transition-all duration-150
        card-shadow select-none
        ${isDragging ? "opacity-30" : "opacity-100"}
        ${isDragOverlay ? "shadow-2xl ring-2 ring-indigo-500/30 rotate-2 scale-105" : ""}
      `}
    >
      {/* Labels */}
      {task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.labels.map((label) => (
            <span
              key={label}
              className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full
                ${LABEL_COLORS[label] ?? "bg-gray-500/20 text-gray-400"}`}
            >
              {label}
            </span>
          ))}
        </div>
      )}

      {/* Title */}
      <p className="text-sm font-medium text-gray-200 leading-snug">{task.title}</p>

      {/* Description preview */}
      {task.description && (
        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{task.description}</p>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-2">
          {/* Priority */}
          <div className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${priority.dotClass}`} />
            <span className="text-[10px] text-gray-500 uppercase">{priority.label}</span>
          </div>

          {/* Due date */}
          {task.dueDate && (() => {
            const { text, isOverdue } = formatDueDate(task.dueDate);
            return (
              <span
                className={`text-[10px] ${isOverdue ? "text-red-400" : "text-gray-500"}`}
              >
                {text}
              </span>
            );
          })()}
        </div>

        <div className="flex items-center gap-2">
          {/* Delete button */}
          {onDelete && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="opacity-0 group-hover:opacity-100 text-gray-600 hover:text-red-400 transition-all p-0.5"
              title="Delete task"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          )}

          {/* Assignee avatar */}
          {task.assignee && (
            <div
              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-medium text-white"
              style={{ backgroundColor: task.assignee.avatarColor }}
              title={task.assignee.name}
            >
              {task.assignee.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
