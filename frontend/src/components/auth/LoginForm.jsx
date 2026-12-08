
import { useState } from "react";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
} from "lucide-react";
import {
  useNavigate,
  Link,
} from "react-router-dom";
import { loginUser } from "../../services/authService";

export default function LoginForm() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState("Doctor");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.email.trim() || !formData.password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      // Authenticate using the backend and MongoDB
      const user = await loginUser({
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      });

      // Verify selected role
      if (user.role !== selectedRole) {
        setError(
          `This account is registered as ${user.role}. Please select the correct role.`
        );
        return;
      }

      // Save authenticated user details
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("token", user.token);

      // Redirect according to registered role
      if (user.role === "Doctor") {
        navigate("/doctor");
      } else if (user.role === "Patient") {
        navigate("/patient");
      } else {
        setError("Invalid user role. Please contact support.");
      }

    } catch (err) {
      const status = err.response?.status;
      const message = err.response?.data?.message;

      if (status === 404 || message?.toLowerCase().includes("not found")) {
        setError("Account not found. Please sign up first.");
      } else if (status === 401) {
        setError("Incorrect email or password. Please try again.");
      } else {
        setError(message || "Unable to sign in. Please check your connection and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center bg-white px-8">
      <div className="w-full max-w-md">

        <div className="mb-10">
          <h2 className="text-4xl font-bold text-gray-900">
            Welcome Back
          </h2>
          <p className="text-gray-500 mt-3">
            Sign in to continue your oral cancer screening workflow.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Role Selection */}
          <div>
            <label className="block mb-3 font-medium">
              Select Role
            </label>

            <div className="grid grid-cols-2 gap-3">
              {["Doctor", "Patient"].map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setSelectedRole(role);
                    setError("");
                  }}
                  className={`border rounded-xl py-3 font-medium transition ${
                    selectedRole === role
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-700"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block mb-2 font-medium">
              Email Address
            </label>

            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-4 text-gray-400"
              />

              <input
                type="email"
                name="email"
                placeholder="example@gmail.com"
                value={formData.email}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-xl pl-11 pr-4 py-3 focus:outline-none focus:border-blue-600"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block mb-2 font-medium">
              Password
            </label>

            <div className="relative">
              <Lock
                size={18}
                className="absolute left-4 top-4 text-gray-400"
              />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                className="w-full border border-gray-300 rounded-xl pl-11 pr-12 py-3 focus:outline-none focus:border-blue-600"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-4 text-gray-400"
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm"
            >
              {error}

              {error.toLowerCase().includes("not found") && (
                <div className="mt-2">
                  <Link
                    to="/register"
                    className="font-semibold underline"
                  >
                    Sign up here
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Forgot Password */}
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-blue-600 text-sm font-medium hover:underline"
            >
              Forgot Password?
            </Link>
          </div>

          {/* Sign In */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-700 text-white py-3 rounded-xl font-semibold hover:bg-blue-800 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>

        </form>

        <div className="mt-6 text-center text-gray-600">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="text-blue-600 font-semibold hover:underline"
          >
            Sign Up
          </Link>
        </div>

      </div>
    </div>
  );
}
