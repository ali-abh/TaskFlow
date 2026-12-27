import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem("refresh_token");
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_URL}/api/auth/refresh/`, {
            refresh,
          });
          localStorage.setItem("access_token", data.access);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
          if (typeof window !== "undefined") {
            window.location.href = "/login";
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth
export const register = (payload: {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
}) => api.post("/api/auth/register/", payload);

export const login = (username: string, password: string) =>
  api.post("/api/auth/login/", { username, password });

export const getMe = () => api.get("/api/auth/me/");

// Projects
export const getProjects = () => api.get("/api/projects/");
export const getProject = (id: number) => api.get(`/api/projects/${id}/`);
export const createProject = (data: { name: string; description?: string }) =>
  api.post("/api/projects/", data);
export const updateProject = (id: number, data: Partial<{ name: string; description: string }>) =>
  api.patch(`/api/projects/${id}/`, data);
export const deleteProject = (id: number) => api.delete(`/api/projects/${id}/`);

// Tasks
export const getTasks = (params?: { project?: number; status?: string }) =>
  api.get("/api/tasks/", { params });
export const createTask = (data: {
  title: string;
  description?: string;
  project: number;
  status?: string;
  priority?: string;
  due_date?: string | null;
}) => api.post("/api/tasks/", data);
export const updateTask = (id: number, data: Record<string, unknown>) =>
  api.patch(`/api/tasks/${id}/`, data);
export const deleteTask = (id: number) => api.delete(`/api/tasks/${id}/`);

// Admin – users
export const getUsers = (params?: { search?: string; is_active?: string; is_staff?: string }) =>
  api.get("/api/auth/users/", { params });
export const updateUser = (id: number, data: Record<string, unknown>) =>
  api.patch(`/api/auth/users/${id}/`, data);
export const deleteUser = (id: number) => api.delete(`/api/auth/users/${id}/`);
export const toggleUserActive = (id: number) =>
  api.post(`/api/auth/users/${id}/toggle_active/`);
