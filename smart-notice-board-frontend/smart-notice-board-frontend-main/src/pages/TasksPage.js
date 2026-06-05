import { useEffect, useMemo, useState } from "react";
import { createNotice, deleteNotice, getNotices } from "../services/api";
import TaskForm from "../components/TaskForm";
import TaskList from "../components/TaskList";
import "./TasksPage.css";

function TasksPage() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const role = localStorage.getItem("role") || "teacher";
  const isAdmin = useMemo(() => role === "admin", [role]);

  useEffect(() => {
    let active = true;

    const loadNotices = async () => {
      try {
        setLoading(true);
        const response = await getNotices();
        if (active) {
          setNotices(Array.isArray(response) ? response : []);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError.message || "Unable to load notices");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadNotices();

    return () => {
      active = false;
    };
  }, []);

  const addNotice = async (notice) => {
    const token = localStorage.getItem("token");
    setError("");

    try {
      const result = await createNotice(notice, token);
      if (result && result.notice) {
        setNotices((current) => [result.notice, ...current]);
      }
    } catch (createError) {
      setError(createError.message || "Failed to create notice");
      throw createError;
    }
  };

  const removeNotice = async (id) => {
    const token = localStorage.getItem("token");
    setError("");

    try {
      await deleteNotice(id, token);
      setNotices((current) => current.filter((notice) => notice._id !== id));
    } catch (deleteError) {
      setError(deleteError.message || "Failed to delete notice");
    }
  };

  const logoutHandler = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    window.location.href = "/login";
  };

  return (
    <div className="board-shell">
      <div className="board-card">
        <div className="board-header">
          <div>
            <p className="board-kicker">Authenticated notice board</p>
            <h1>Notice Board</h1>
            <p className="board-subtitle">
              {isAdmin
                ? "Create, update, and remove notices for staff and students."
                : "View the latest active notices published by the admin team."}
            </p>
          </div>

          <button className="logout-button" onClick={logoutHandler}>
            Logout
          </button>
        </div>

        {error ? <div className="board-alert">{error}</div> : null}

        {isAdmin ? (
          <TaskForm onAdd={addNotice} />
        ) : (
          <div className="board-note">Only admins can publish new notices.</div>
        )}

        {loading ? (
          <div className="empty-state">Loading notices...</div>
        ) : (
          <TaskList tasks={notices} onDelete={isAdmin ? removeNotice : null} />
        )}
      </div>
    </div>
  );
}

export default TasksPage;
