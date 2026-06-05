import { useState } from "react";

function getDefaultExpiryDate() {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function TaskForm({ onAdd }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [expiryDate, setExpiryDate] = useState(getDefaultExpiryDate());
  const [error, setError] = useState("");

  const submitHandler = async (event) => {
    event.preventDefault();
    setError("");

    if (!title.trim() || !description.trim() || !expiryDate) {
      setError("Please fill in the title, description, and expiry date.");
      return;
    }

    try {
      await onAdd({
        title: title.trim(),
        description: description.trim(),
        category,
        expiryDate,
      });

      setTitle("");
      setDescription("");
      setCategory("General");
      setExpiryDate(getDefaultExpiryDate());
    } catch {
      // Parent already reports the error.
    }
  };

  return (
    <form className="notice-form" onSubmit={submitHandler}>
      <input
        type="text"
        placeholder="Notice title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />

      <input
        type="text"
        placeholder="Short description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />

      <select value={category} onChange={(event) => setCategory(event.target.value)}>
        <option value="General">General</option>
        <option value="Exam">Exam</option>
        <option value="Holiday">Holiday</option>
        <option value="Urgent">Urgent</option>
      </select>

      <input
        type="date"
        value={expiryDate}
        min={getTodayDate()}
        onChange={(event) => setExpiryDate(event.target.value)}
      />

      <button type="submit">Add notice</button>
      {error ? <div className="form-error">{error}</div> : null}
    </form>
  );
}

export default TaskForm;
