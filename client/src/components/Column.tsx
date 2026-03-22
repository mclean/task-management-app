import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import TaskCard from "./TaskCard";

interface Task {
  _id: string;
  title: string;
  description: string;
  column: string;
  position: number;
  priority: "low" | "medium" | "high" | "urgent";
  assignee: { _id: string; name: string; avatarColor: string } | null;
  labels: string[];
  dueDate: string | null;
}

interface ColumnProps {
  id: string;
  title: string;
  color: string;
  tasks: Task[];
  onAddTask: () => void;
  onDeleteTask: (taskId: string) => void;
}

export default function Column({ id, title, color, tasks, onAddTask, onDeleteTask }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div className="flex-shrink-0 w-72">
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: color }}
          />
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
            {title}
          </h2>
          <span className="text-xs text-gray-500 bg-board-column px-1.5 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={onAddTask}
          className="text-gray-500 hover:text-gray-300 transition-colors p-1 rounded hover:bg-white/5"
          title={`Add task to ${title}`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>

      {/* Task list */}
      <div
        ref={setNodeRef}
        className={`
          flex flex-col gap-2.5 min-h-[200px] p-2 rounded-xl transition-colors duration-200
          ${isOver ? "bg-indigo-500/5 ring-1 ring-indigo-500/20" : "bg-transparent"}
        `}
      >
        <SortableContext
          items={tasks.map((t) => t._id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onDelete={() => onDeleteTask(task._id)}
            />
          ))}
        </SortableContext>

        {tasks.length === 0 && !isOver && (
          <div className="column-drop-indicator flex items-center justify-center text-gray-600 text-sm">
            Drop tasks here
          </div>
        )}
      </div>
    </div>
  );
}
