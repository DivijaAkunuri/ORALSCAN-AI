
import axios from "axios";

const API = "http://localhost:5000/api/auth";

const authApi = axios.create({
  baseURL: API,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export const registerUser = async (userData) => {
  const response = await authApi.post("/register", userData);
  return response.data;
};

export const loginUser = async (userData) => {
  const response = await authApi.post("/login", userData);
  return response.data;
};
