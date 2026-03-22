# Task Management App

A real-time collaborative Kanban board built with React, Express, Socket.io, and MongoDB.

## Features

- **Kanban Board** - Drag-and-drop task management across customizable columns
- **Real-time Collaboration** - Live updates via Socket.io when teammates move or edit tasks
- **Authentication** - JWT-based signup/login with bcrypt password hashing
- **Task Management** - Create, edit, delete, and move tasks with priority levels, due dates, and assignees
- **Multiple Boards** - Organize work across separate boards
- **Dark Theme** - Built-in dark Kanban UI with Tailwind CSS

## Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | React 18, Vite, TypeScript        |
| Styling   | Tailwind CSS (dark theme)         |
| DnD       | @dnd-kit/core, @dnd-kit/sortable  |
| Backend   | Node.js, Express, TypeScript      |
| Realtime  | Socket.io                         |
| Database  | MongoDB with Mongoose             |
| Auth      | JSON Web Tokens, bcryptjs         |

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB instance (local or Atlas)

### Setup

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd task-management-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   ```bash
   cp server/.env.example server/.env
   # Edit server/.env with your MongoDB URI and JWT secret
   ```

4. Start development servers:
   ```bash
   npm run dev
   ```

   This runs the Express API on `http://localhost:3001` and the Vite dev server on `http://localhost:5173`.

### Production Build

```bash
npm run build
npm start
```

## Project Structure

```
task-management-app/
├── client/                  # React frontend
│   ├── src/
│   │   ├── components/      # Board, Column, TaskCard, CreateTaskModal
│   │   ├── context/         # AuthContext provider
│   │   ├── hooks/           # useSocket hook
│   │   ├── lib/             # Axios API client
│   │   ├── App.tsx          # Router setup
│   │   └── main.tsx         # Entry point
│   └── index.html
├── server/                  # Express backend
│   ├── src/
│   │   ├── models/          # Mongoose schemas (User, Board, Task)
│   │   ├── routes/          # REST API routes
│   │   ├── middleware/       # JWT auth middleware
│   │   ├── socket/          # Socket.io event handlers
│   │   └── index.ts         # Server entry point
│   └── .env.example
└── package.json             # Workspace root
```

## API Endpoints

| Method | Endpoint              | Description          |
|--------|-----------------------|----------------------|
| POST   | /api/auth/register    | Create account       |
| POST   | /api/auth/login       | Sign in, receive JWT |
| GET    | /api/boards           | List user's boards   |
| POST   | /api/boards           | Create a board       |
| GET    | /api/boards/:id       | Get board details    |
| PUT    | /api/boards/:id       | Update board         |
| DELETE | /api/boards/:id       | Delete board         |
| GET    | /api/tasks/board/:id  | List tasks on board  |
| POST   | /api/tasks            | Create a task        |
| PUT    | /api/tasks/:id        | Update a task        |
| PUT    | /api/tasks/:id/move   | Move task to column  |
| DELETE | /api/tasks/:id        | Delete a task        |

## Socket Events

| Event           | Direction       | Payload                        |
|-----------------|-----------------|--------------------------------|
| join-board      | client -> server| `{ boardId }`                  |
| leave-board     | client -> server| `{ boardId }`                  |
| task-created    | server -> client| `Task`                         |
| task-updated    | server -> client| `Task`                         |
| task-moved      | server -> client| `{ taskId, column, position }` |
| task-deleted    | server -> client| `{ taskId }`                   |
