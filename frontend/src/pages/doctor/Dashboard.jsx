
import { useEffect, useState } from "react";

import Navbar from "../../components/navbar/Navbar";
import StatCard from "../../components/dashboard/StatCard";
import RecentScreenings from "../../components/dashboard/RecentScreenings";
import UploadCard from "../../components/dashboard/UploadCard";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalScreenings: 0,
    normal: 0,
    precancerous: 0,
    cancerous: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = JSON.parse(
    localStorage.getItem("user") || "null"
  );

  const doctorName = user?.name || "Doctor";

  const currentDate = new Date().toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }
  );

  useEffect(() => {
    const fetchDoctorStats = async () => {
      try {
        const token =
          user?.token || localStorage.getItem("token");

        if (!token) {
          throw new Error("Please sign in again.");
        }

        const response = await fetch(
          "http://localhost:5000/api/upload/doctor-stats",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load dashboard statistics."
          );
        }

        setStats({
          totalScreenings: result.totalScreenings || 0,
          normal: result.normal || 0,
          precancerous: result.precancerous || 0,
          cancerous: result.cancerous || 0,
        });

      } catch (err) {
        console.error("Doctor dashboard error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorStats();
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F7FB]">

      <Navbar />

      <div className="p-8">

        {/* DOCTOR WELCOME */}
        <div>
          <h1 className="text-4xl font-bold text-primary">
            Good Morning, Dr. {doctorName} 👋
          </h1>

          <p className="text-gray-500 mt-2">
            {currentDate} — Here's your screening overview
          </p>
        </div>

        {/* DASHBOARD STATISTICS */}
        <div className="grid lg:grid-cols-4 gap-5 mt-8">

          <StatCard
            title="TOTAL SCANS"
            value={loading ? "..." : stats.totalScreenings}
            color="dark"
          />

          <StatCard
            title="NORMAL"
            value={loading ? "..." : stats.normal}
            color="green"
          />

          <StatCard
            title="PRE-CANCEROUS"
            value={loading ? "..." : stats.precancerous}
            color="yellow"
          />

          <StatCard
            title="CANCEROUS"
            value={loading ? "..." : stats.cancerous}
            color="red"
          />

        </div>

        {error && (
          <p className="text-red-600 text-sm mt-4">
            {error}
          </p>
        )}

        {/* RECENT SCREENINGS AND NEW SCREENING */}
        <div className="grid lg:grid-cols-2 gap-6 mt-8">

          <RecentScreenings />

          <UploadCard />

        </div>

      </div>

    </div>
  );
}
