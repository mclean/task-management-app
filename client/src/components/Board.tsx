import { useState, useEffect, useCallback } from "react";
import {
  DndContext,
  DragOverlay,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { boardsApi, tasksApi } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../hooks/useSocket";
import Column from "./Column";
import TaskCard from "./TaskCard";
import CreateTaskModal from "./CreateTaskModal";

interface TaskData {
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

interface BoardData {
  _id: string;
  title: string;
  description: string;
  columns: { id: string; title: string; color: string }[];
}

export default function Board() {
  const { user, logout } = useAuth();
  const [board, setBoard] = useState<BoardData | null>(null);
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [activeTask, setActiveTask] = useState<TaskData | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createInColumn, setCreateInColumn] = useState("todo");
  const [loading, setLoading] = useState(true);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // Load or create default board
  useEffect(() => {
    async function loadBoard() {
      try {
        const { data } = await boardsApi.list();
        let currentBoard: BoardData;

        if (data.boards.length > 0) {
          currentBoard = data.boards[0];
        } else {
          const { data: created } = await boardsApi.create({
            title: "My Board",
            description: "Default project board",
          });
          currentBoard = created.board;
        }

        setBoard(currentBoard);

        const { data: taskData } = await tasksApi.listByBoard(currentBoard._id);
        setTasks(taskData.tasks);
      } catch (err) {
        console.error("Failed to load board:", err);
      } finally {
        setLoading(false);
      }
    }

    loadBoard();
  }, []);

  // Socket handlers for real-time updates
  const handleTaskCreated = useCallback((task: TaskData) => {
    setTasks((prev) => {
      if (prev.some((t) => t._id === task._id)) return prev;
      return [...prev, task];
    });
  }, []);

  const handleTaskUpdated = useCallback((task: TaskData) => {
    setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
  }, []);

  const handleTaskMoved = useCallback(
    (data: { taskId: string; column: string; position: number; task: TaskData }) => {
      setTasks((prev) =>
        prev.map((t) =>
          t._id === data.taskId
            ? { ...t, column: data.column, position: data.position }
            : t
        )
      );
    },
    []
  );

  const handleTaskDeleted = useCallback((data: { taskId: string }) => {
    setTasks((prev) => prev.filter((t) => t._id !== data.taskId));
  }, []);

  useSocket(board?._id ?? null, {
    "task-created": handleTaskCreated,
    "task-updated": handleTaskUpdated,
    "task-moved": handleTaskMoved,
    "task-deleted": handleTaskDeleted,
  });

  // Drag and drop handlers
  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t._id === event.active.id);
    if (task) setActiveTask(task);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = tasks.find((t) => t._id === activeId);
    const overTask = tasks.find((t) => t._id === overId);

    if (!activeTask) return;

    // Determine target column - either from the task being hovered or the column itself
    const targetColumn = overTask ? overTask.column : overId;
    if (!board?.columns.some((c) => c.id === targetColumn) && !overTask) return;

    if (activeTask.column !== (overTask?.column ?? targetColumn)) {
      setTasks((prev) => {
        return prev.map((t) =>
          t._id === activeId
            ? { ...t, column: overTask?.column ?? targetColumn }
            : t
        );
      });
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    const activeTask = tasks.find((t) => t._id === activeId);
    if (!activeTask) return;

    const targetColumn = tasks.find((t) => t._id === overId)?.column ?? overId;
    const columnTasks = tasks
      .filter((t) => t.column === targetColumn && t._id !== activeId)
      .sort((a, b) => a.position - b.position);

    const overIndex = columnTasks.findIndex((t) => t._id === overId);
    const newPosition = overIndex >= 0 ? overIndex : columnTasks.length;

    // Optimistic update
    setTasks((prev) => {
      const updated = prev.map((t) =>
        t._id === activeId ? { ...t, column: targetColumn, position: newPosition } : t
      );
      return updated;
    });

    try {
      await tasksApi.move(activeId, targetColumn, newPosition);
    } catch (err) {
      console.error("Failed to move task:", err);
      // Reload tasks on error
      if (board) {
        const { data } = await tasksApi.listByBoard(board._id);
        setTasks(data.tasks);
      }
    }
  }

  function openCreateModal(columnId: string) {
    setCreateInColumn(columnId);
    setShowCreateModal(true);
  }

  async function handleCreateTask(taskData: {
    title: string;
    description: string;
    priority: string;
    dueDate: string;
  }) {
    if (!board) return;
    try {
      await tasksApi.create({
        ...taskData,
        column: createInColumn,
        board: board._id,
      });
      setShowCreateModal(false);
    } catch (err) {
      console.error("Failed to create task:", err);
    }
  }

  async function handleDeleteTask(taskId: string) {
    try {
      await tasksApi.delete(taskId);
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  if (!board) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Failed to load board
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-board-border bg-board-bg/80 backdrop-blur-sm sticky top-0 z-30">
        <div>
          <h1 className="text-xl font-bold text-white">{board.title}</h1>
          {board.description && (
            <p className="text-sm text-gray-500 mt-0.5">{board.description}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium text-white"
              style={{ backgroundColor: user?.avatarColor ?? "#6366f1" }}
            >
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm text-gray-300 hidden sm:inline">{user?.name}</span>
          </div>
          <button onClick={logout} className="btn-ghost text-sm">
            Sign out
          </button>
        </div>
      </header>

      {/* Board */}
      <div className="flex-1 overflow-x-auto p-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-5 h-full min-h-[calc(100vh-120px)]">
            {board.columns.map((column) => {
              const columnTasks = tasks
                .filter((t) => t.column === column.id)
                .sort((a, b) => a.position - b.position);

              return (
                <Column
                  key={column.id}
                  id={column.id}
                  title={column.title}
                  color={column.color}
                  tasks={columnTasks}
                  onAddTask={() => openCreateModal(column.id)}
                  onDeleteTask={handleDeleteTask}
                />
              );
            })}
          </div>

          <DragOverlay>
            {activeTask && <TaskCard task={activeTask} isDragOverlay />}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Create Task Modal */}
      {showCreateModal && (
        <CreateTaskModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateTask}
          columnName={
            board.columns.find((c) => c.id === createInColumn)?.title ?? "To Do"
          }
        />
      )}
    </div>
  );
}
