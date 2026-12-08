
import { useState } from "react";
import {
  Camera,
  UploadCloud,
  Search,
  UserRound,
  Eye,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api/upload/doctor-patient";

export default function UploadCard() {
  const navigate = useNavigate();

  const [patientId, setPatientId] = useState("");
  const [patient, setPatient] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (event) => {
    event.preventDefault();

    const searchId = patientId.trim().toUpperCase();

    if (!searchId) {
      setError("Please enter a Patient ID.");
      setPatient(null);
      setReports([]);
      return;
    }

    setLoading(true);
    setError("");
    setPatient(null);
    setReports([]);

    try {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      const token = user?.token || localStorage.getItem("token");

      if (!token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/${encodeURIComponent(searchId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Patient not found.");
      }

      setPatient(result.patient);
      setReports(result.reports || []);
    } catch (err) {
      setError(err.message || "Unable to search for this patient.");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Open the exact saved screening selected by the doctor.
  const handleViewReport = (report) => {
    navigate("/doctor/screening-result", {
      state: {
        ...report,
        scanId: report._id,
        patientName: patient.name,
        patientId: patient.patientId,
        email: patient.email || report.email || "",
      },
    });
  };

  return (
    <div className="space-y-5">

      {/* NEW SCREENING */}
      <div className="bg-white rounded-3xl p-6 shadow-sm">
        <h2 className="text-xl font-bold mb-6">
          New Screening
        </h2>

        <button
          type="button"
          onClick={() => navigate("/doctor/new-screening")}
          className="w-full border-2 border-dashed border-blue-300 rounded-3xl h-[320px] flex flex-col justify-center items-center cursor-pointer hover:bg-blue-50 transition"
        >
          <Camera size={50} className="text-primary" />

          <h3 className="mt-6 font-semibold text-lg">
            Upload Lesion Image
          </h3>

          <p className="text-gray-500 mt-2">
            JPG, PNG up to 10 MB
          </p>

          <div className="mt-6 flex items-center gap-2 bg-primary text-white px-5 py-3 rounded-xl">
            <UploadCloud size={18} />
            <span>Select File</span>
          </div>
        </button>
      </div>

      {/* SEARCH PATIENT */}
      <div className="bg-white rounded-3xl p-6 shadow-sm">
        <h2 className="text-xl font-bold mb-2">
          Search Patient by ID
        </h2>

        <p className="text-sm text-gray-500 mb-5">
          Enter the patient's registered ID to view their saved screening records.
        </p>

        <form
          onSubmit={handleSearch}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={patientId}
            onChange={(event) => setPatientId(event.target.value)}
            placeholder="Enter Patient ID (e.g. OS-XXXXXXXXXXXX)"
            className="flex-1 h-11 border border-gray-300 rounded-xl px-4 text-sm outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="h-11 px-5 rounded-xl bg-primary text-white flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
          >
            <Search size={17} />
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {error && (
          <p className="text-sm text-red-600 mt-4">
            {error}
          </p>
        )}

        {/* PATIENT DETAILS - ONLY AFTER SEARCH */}
        {patient && (
          <div className="mt-6 border-t pt-5">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-full bg-blue-50 flex items-center justify-center">
                <UserRound className="text-primary" size={22} />
              </div>

              <div>
                <h3 className="font-semibold text-gray-800">
                  {patient.name}
                </h3>

                <p className="text-sm text-gray-500">
                  Patient ID: {patient.patientId}
                </p>
              </div>
            </div>

            <h3 className="font-semibold text-gray-700 mb-3">
              Saved Screening Records ({reports.length})
            </h3>

            {reports.length === 0 ? (
              <p className="text-sm text-gray-500 bg-gray-50 rounded-xl p-4">
                No screening records found for this patient.
              </p>
            ) : (
              <div className="space-y-3">
                {reports.map((report) => (
                  <div
                    key={report._id}
                    className="border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <p className="font-medium text-gray-800">
                        {report.prediction || "Pending"}
                      </p>

                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(report.createdAt)}
                        {report.lesionSite
                          ? ` • ${report.lesionSite}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <span className="text-xs text-gray-500">
                        Confidence:{" "}
                        {Number(report.confidence || 0).toFixed(2)}%
                      </span>

                      <button
                        type="button"
                        onClick={() => handleViewReport(report)}
                        title="View screening report"
                        aria-label="View screening report"
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50 transition"
                      >
                        <Eye size={20} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
