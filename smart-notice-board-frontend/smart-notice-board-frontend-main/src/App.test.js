import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the login screen by default", () => {
  render(<App />);
  expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
});
