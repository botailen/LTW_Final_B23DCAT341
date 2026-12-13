import { render, screen, fireEvent } from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  global.fetch = jest.fn(() =>
    Promise.resolve({
      ok: false,
      status: 401,
      statusText: "Unauthorized",
      text: () => Promise.resolve("Unauthorized"),
    })
  );
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("renders student name and Please Login in TopBar when logged out", () => {
  render(<App />);
  expect(screen.getByText(/DươngAnh Vũ_B23DCAT341/i)).toBeInTheDocument();
  expect(screen.getByText(/^Please Login$/)).toBeInTheDocument();
});

test("hides user list and displays LoginRegister view when logged out", () => {
  render(<App />);
  expect(screen.queryByText(/Ian Malcolm/i)).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Login$/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Register Me/i })).toBeInTheDocument();
});

test("shows error if registration passwords do not match", () => {
  render(<App />);
  const loginInputs = screen.getAllByLabelText(/Login Name/i);
  const passwordInputs = screen.getAllByLabelText(/^Password/i);

  fireEvent.change(loginInputs[1], { target: { value: "testuser" } });
  fireEvent.change(screen.getByLabelText(/First Name/i), {
    target: { value: "Test" },
  });
  fireEvent.change(screen.getByLabelText(/Last Name/i), {
    target: { value: "User" },
  });
  fireEvent.change(passwordInputs[1], { target: { value: "abc123" } });
  fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
    target: { value: "xyz789" },
  });

  fireEvent.click(screen.getByRole("button", { name: /Register Me/i }));
  expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();
});
