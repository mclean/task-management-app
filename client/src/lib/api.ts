import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Auth
export const authApi = {
  login: (email: string, password: string) =>
    api.post("/auth/login", { email, password }),
  register: (name: string, email: string, password: string) =>
    api.post("/auth/register", { name, email, password }),
  me: () => api.get("/auth/me"),
};

// Boards
export const boardsApi = {
  list: () => api.get("/boards"),
  get: (id: string) => api.get(`/boards/${id}`),
  create: (data: { title: string; description?: string }) =>
    api.post("/boards", data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/boards/${id}`, data),
  delete: (id: string) => api.delete(`/boards/${id}`),
};

// Tasks
export const tasksApi = {
  listByBoard: (boardId: string) => api.get(`/tasks/board/${boardId}`),
  create: (data: {
    title: string;
    description?: string;
    column?: string;
    priority?: string;
    board: string;
    assignee?: string;
    labels?: string[];
    dueDate?: string;
  }) => api.post("/tasks", data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/tasks/${id}`, data),
  move: (id: string, column: string, position: number) =>
    api.put(`/tasks/${id}/move`, { column, position }),
  delete: (id: string) => api.delete(`/tasks/${id}`),
};

export default api;
