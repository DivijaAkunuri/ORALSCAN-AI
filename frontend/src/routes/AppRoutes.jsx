import { BrowserRouter, Routes, Route } from "react-router-dom";

// Auth Pages
import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

// Doctor Pages
import Dashboard from "../pages/doctor/Dashboard";
import NewScreening from "../pages/doctor/NewScreening";
import ScreeningResult from "../pages/doctor/ScreeningResult";
// Patient Pages
import PatientDashboard from "../pages/patient/Dashboard";
import PatientNewScreening from "../pages/patient/NewScreening";
import PatientScreeningResult from "../pages/patient/ScreeningResult";

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Authentication Routes */}
        <Route
          path="/"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* Doctor Dashboard */}
        <Route
          path="/doctor"
          element={<Dashboard />}
        />
        <Route
        path="/doctor/new-screening"
        element={<NewScreening />}
        />
        <Route
          path="/doctor/screening-result"
          element={<ScreeningResult />}
        />

        {/* Patient Dashboard */}
        <Route
          path="/patient"
          element={<PatientDashboard />}
        />
        <Route
        path="/patient/new-screening"
        element={<PatientNewScreening />}
        />
        <Route
          path="/patient/screening-result"
          element={<PatientScreeningResult />}
        />

      </Routes>
    </BrowserRouter>
  );
}