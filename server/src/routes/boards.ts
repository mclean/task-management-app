import { Router, Request, Response } from "express";
import Board from "../models/Board";
import Task from "../models/Task";
import { authenticate } from "../middleware/auth";

const router = Router();

// All board routes require authentication
router.use(authenticate);

// GET /api/boards - list boards the user owns or is a member of
router.get("/", async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const boards = await Board.find({
      $or: [{ owner: userId }, { members: userId }],
    }).sort({ updatedAt: -1 });

    res.json({ boards });
  } catch (err) {
    console.error("List boards error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// POST /api/boards - create a new board
router.post("/", async (req: Request, res: Response) => {
  try {
    const { title, description, columns } = req.body;
    const board = await Board.create({
      title,
      description,
      columns,
      owner: req.user!.userId,
      members: [],
    });

    const populated = await Board.findById(board._id);
    res.status(201).json({ board: populated });
  } catch (err: any) {
    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((e: any) => e.message);
      res.status(400).json({ error: messages.join(", ") });
      return;
    }
    console.error("Create board error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// GET /api/boards/:id
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const board = await Board.findById(req.params.id);
    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    const userId = req.user!.userId;
    const isMember =
      board.owner._id.toString() === userId ||
      board.members.some((m) => m._id.toString() === userId);

    if (!isMember) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    res.json({ board });
  } catch (err) {
    console.error("Get board error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// PUT /api/boards/:id
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const board = await Board.findById(req.params.id);
    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    if (board.owner._id.toString() !== req.user!.userId) {
      res.status(403).json({ error: "Only the board owner can edit it" });
      return;
    }

    const { title, description, columns, members } = req.body;
    if (title !== undefined) board.title = title;
    if (description !== undefined) board.description = description;
    if (columns !== undefined) board.columns = columns;
    if (members !== undefined) board.members = members;

    await board.save();
    const updated = await Board.findById(board._id);
    res.json({ board: updated });
  } catch (err) {
    console.error("Update board error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// DELETE /api/boards/:id
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const board = await Board.findById(req.params.id);
    if (!board) {
      res.status(404).json({ error: "Board not found" });
      return;
    }

    if (board.owner._id.toString() !== req.user!.userId) {
      res.status(403).json({ error: "Only the board owner can delete it" });
      return;
    }

    // Delete all tasks on the board
    await Task.deleteMany({ board: board._id });
    await board.deleteOne();

    res.json({ message: "Board deleted" });
  } catch (err) {
    console.error("Delete board error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
