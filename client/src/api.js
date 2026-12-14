
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000" + "/api";

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data.errors?.map((item) => item.message || item).join(", ") ||
      data.error ||
      "Something went wrong. Please try again.";

    const error = new Error(message);
    error.status = response.status;
    error.validationErrors = Array.isArray(data.errors)
      ? data.errors.map((item) => item.message || item)
      : [];
    throw error;
  }

  return data;
}
