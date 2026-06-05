function TaskList({ tasks, onDelete }) {
  if (!tasks.length) {
    return <div className="empty-state">No active notices found.</div>;
  }

  return (
    <ul className="notice-list">
      {tasks.map((task) => {
        const expiryLabel = task.expiryDate
          ? new Date(task.expiryDate).toLocaleDateString()
          : "No expiry date";

        return (
          <li key={task._id} className="notice-item">
            <div className="notice-main">
              <div className="notice-topline">
                <strong>{task.title}</strong>
                <span className="notice-pill">{task.category || "General"}</span>
              </div>
              <p>{task.description}</p>
              <small>Expires on {expiryLabel}</small>
            </div>

            {onDelete ? (
              <div className="notice-actions">
                <button type="button" onClick={() => onDelete(task._id)}>
                  Delete
                </button>
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export default TaskList;
