import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Board from "./components/Board";

function LoginPage() {
  const { login, register, error, loading } = useAuth();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>, mode: "login" | "register") => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = form.get("email") as string;
    const password = form.get("password") as string;

    if (mode === "register") {
      const name = form.get("name") as string;
      await register(name, email, password);
    } else {
      await login(email, password);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white">TaskBoard</h1>
          <p className="text-gray-400 mt-2">Collaborative task management</p>
        </div>

        <div className="bg-board-card border border-board-border rounded-xl p-6 card-shadow">
          <div className="flex gap-4 mb-6">
            <button
              className="flex-1 py-2 text-center rounded-lg bg-indigo-600 text-white font-medium"
              id="login-tab"
            >
              Sign In
            </button>
            <button
              className="flex-1 py-2 text-center rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
              id="register-tab"
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={(e) => handleSubmit(e, "login")} className="space-y-4">
            <div className="hidden">
              <label className="block text-sm font-medium text-gray-300 mb-1">Name</label>
              <input name="name" type="text" className="input-field" placeholder="Your name" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Email</label>
              <input name="email" type="email" required className="input-field" placeholder="you@example.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
              <input name="password" type="password" required className="input-field" placeholder="Min 8 characters" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? "Please wait..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <LoginPage />} />
      <Route path="/" element={user ? <Board /> : <Navigate to="/login" />} />
    </Routes>
  );
}

export default App;
