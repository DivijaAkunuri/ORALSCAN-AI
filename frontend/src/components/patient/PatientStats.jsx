
import { useEffect, useState } from "react";

const API_URL = "http://localhost:5000/api/upload/my-stats";

export default function PatientStats() {
  const [stats, setStats] = useState({
    totalScreenings: 0,
    latestStatus: "No screenings yet",
    lastScreening: null,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const user = JSON.parse(localStorage.getItem("user") || "null");
        const token = user?.token || localStorage.getItem("token");

        const response = await fetch(API_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to load statistics");
        }

        setStats({
          totalScreenings: result.totalScreenings ?? 0,
          latestStatus: result.latestStatus || "No screenings yet",
          lastScreening: result.lastScreening || null,
        });
      } catch (error) {
        console.error("Statistics error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const status = stats.latestStatus;

  const statusColor =
    status === "Normal"
      ? "bg-green-50 text-green-700"
      : status === "Pre-cancerous"
        ? "bg-amber-50 text-amber-700"
        : status === "Cancerous"
          ? "bg-red-50 text-red-700"
          : "bg-gray-50 text-gray-600";

  const lastDate = stats.lastScreening
    ? new Date(stats.lastScreening).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    : "No screenings yet";

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-8">

      {/* TOTAL SCREENINGS */}
      <div className="bg-purple-50 p-6 rounded-3xl shadow-sm min-h-[130px]">
        <p className="text-sm font-medium text-[#4F7EAC]">
          Total Screenings
        </p>
        <h2 className="text-4xl font-bold mt-2 text-[#2563A6]">
          {loading ? "..." : stats.totalScreenings}
        </h2>
      </div>

      {/* LATEST STATUS */}
      <div className={`${statusColor} p-6 rounded-3xl shadow-sm min-h-[130px]`}>
        <p className="text-sm font-medium opacity-80">
          Latest Status
        </p>
        <h2 className="text-2xl font-bold mt-2">
          {loading ? "..." : status}
        </h2>
      </div>

      {/* LAST SCREENING */}
      <div className="bg-orange-50 p-6 rounded-3xl shadow-sm min-h-[130px]">
        <p className="text-sm font-medium text-orange-700">
          Last Screening
        </p>
        <h2 className="text-2xl font-bold mt-2 text-orange-800">
          {loading ? "..." : lastDate}
        </h2>
      </div>

    </div>
  );
}
