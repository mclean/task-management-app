import { Router, Request, Response } from "express";
import Task from "../models/Task";
import Board from "../models/Board";
import { authenticate } from "../middleware/auth";

const router = Router();

router.use(authenticate);

// GET /api/tasks/board/:boardId - list all tasks for a board
router.get("/board/:boardId", async (req: Request, res: Response) => {
  try {
    const board = await Board.findById(req.params.boardId);
    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    const tasks = await Task.find({ board: req.params.boardId }).sort({
      column: 1,
      position: 1,
    });

    res.json({ tasks });
  } catch (err) {
    console.error("List tasks error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/tasks - create a task
router.post("/", async (req: Request, res: Response) => {
  try {
    const { title, description, column, priority, board, assignee, labels, dueDate } =
      req.body;

    // Get the next position in the target column
    const lastTask = await Task.findOne({ board, column: column || "todo" })
      .sort({ position: -1 })
      .select("position");

    const position = lastTask ? lastTask.position + 1 : 0;

    const task = await Task.create({
      title,
      description,
      column: column || "todo",
      position,
      priority: priority || "medium",
      board,
      assignee: assignee || null,
      creator: req.user!.userId,
      labels: labels || [],
      dueDate: dueDate || null,
    });

    const populated = await Task.findById(task._id);

    // Emit real-time event
    const io = req.app.locals.io;
    io.to(`board:${board}`).emit("task-created", populated);

    res.status(201).json({ task: populated });
  } catch (err: any) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e: any) => e.message);
      res.status(400).json({ error: messages.join(", ") });
      return;
    }
    console.error("Create task error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// PUT /api/tasks/:id - update a task
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    const { title, description, priority, assignee, labels, dueDate } = req.body;
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (priority !== undefined) task.priority = priority;
    if (assignee !== undefined) task.assignee = assignee;
    if (labels !== undefined) task.labels = labels;
    if (dueDate !== undefined) task.dueDate = dueDate;

    await task.save();
    const updated = await Task.findById(task._id);

    const io = req.app.locals.io;
    io.to(`board:${task.board}`).emit("task-updated", updated);

    res.json({ task: updated });
  } catch (err) {
    console.error("Update task error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// PUT /api/tasks/:id/move - move a task to a different column/position
router.put("/:id/move", async (req: Request, res: Response) => {
  try {
    const { column, position } = req.body;
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    const oldColumn = task.column;
    const oldPosition = task.position;

    // If moving within the same column
    if (oldColumn === column) {
      if (position > oldPosition) {
        // Moving down: shift tasks between old and new position up
        await Task.updateMany(
          {
            board: task.board,
            column,
            position: { $gt: oldPosition, $lte: position },
          },
          { $inc: { position: -1 } }
        );
      } else if (position < oldPosition) {
        // Moving up: shift tasks between new and old position down
        await Task.updateMany(
          {
            board: task.board,
            column,
            position: { $gte: position, $lt: oldPosition },
          },
          { $inc: { position: 1 } }
        );
      }
    } else {
      // Moving to a different column
      // Close the gap in the old column
      await Task.updateMany(
        {
          board: task.board,
          column: oldColumn,
          position: { $gt: oldPosition },
        },
        { $inc: { position: -1 } }
      );

      // Make space in the new column
      await Task.updateMany(
        {
          board: task.board,
          column,
          position: { $gte: position },
        },
        { $inc: { position: 1 } }
      );
    }

    task.column = column;
    task.position = position;
    await task.save();

    const updated = await Task.findById(task._id);

    const io = req.app.locals.io;
    io.to(`board:${task.board}`).emit("task-moved", {
      taskId: task._id,
      column,
      position,
      task: updated,
    });

    res.json({ task: updated });
  } catch (err) {
    console.error("Move task error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/tasks/:id
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }

    const boardId = task.board;

    // Close position gap
    await Task.updateMany(
      {
        board: task.board,
        column: task.column,
        position: { $gt: task.position },
      },
      { $inc: { position: -1 } }
    );

    await task.deleteOne();

    const io = req.app.locals.io;
    io.to(`board:${boardId}`).emit("task-deleted", { taskId: req.params.id });

    res.json({ message: "Task deleted" });
  } catch (err) {
    console.error("Delete task error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
