
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";
import ScreeningItem from "./ScreeningItem";

const API_URL = "http://localhost:5000/api/upload";
const BACKEND_URL = "http://localhost:5000";

export default function RecentScreenings() {
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    fetchReports();
  }, []);

  const getToken = () => {
    const user = JSON.parse(localStorage.getItem("user") || "null");
    return user?.token || localStorage.getItem("token");
  };

  const fetchReports = async () => {
    try {
      const token = getToken();

      if (!token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch(`${API_URL}/doctor-reports`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to load screenings.");
      }

      setReports(result.reports || []);
    } catch (err) {
      console.error("Doctor reports error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (report) => {
    try {
      setBusyId(report._id);

      const token = getToken();

      const response = await fetch(
        `${API_URL}/doctor-report/${report._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to open report.");
      }

      const saved = result.report || report;

      navigate("/doctor/screening-result", {
        state: {
          scanId: saved._id,
          patientName: saved.patientName,
          patientId: saved.patientId,
          age: saved.age,
          gender: saved.gender,
          lesionSite: saved.lesionSite,
          createdAt: saved.createdAt,
          imageUrl: saved.imageUrl
            ? `${BACKEND_URL}${saved.imageUrl}`
            : null,
          prediction: saved.prediction,
          confidence: saved.confidence,
          probabilities: {
            normal: saved.probabilities?.normal ?? 0,
            precancerous: saved.probabilities?.precancerous ?? 0,
            cancerous: saved.probabilities?.cancerous ?? 0,
          },
        },
      });
    } catch (err) {
      console.error("View report error:", err);
      window.alert(err.message || "Unable to open report.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDownload = (report) => {
    try {
      setBusyId(report._id);

      const doc = new jsPDF("p", "mm", "a4");

      doc.setFillColor(13, 77, 112);
      doc.rect(0, 0, 210, 32, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text("ORALSCAN-AI", 18, 15);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("SCREENING REPORT", 18, 23);

      let y = 44;

      const addHeading = (heading) => {
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(23, 63, 89);
        doc.text(heading, 18, y);
        y += 9;
      };

      const addRow = (label, value) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(105, 120, 130);
        doc.text(label, 18, y);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(35, 65, 82);
        doc.text(String(value || "Not available"), 75, y);

        y += 8;
      };

      addHeading("Patient Information");

      addRow("Patient Name", report.patientName);
      addRow("Patient ID", report.patientId);
      addRow("Age", report.age ? `${report.age} years` : "Not available");
      addRow("Gender", report.gender);
      addRow("Lesion Site", report.lesionSite);
      addRow(
        "Screening Date",
        report.createdAt
          ? new Date(report.createdAt).toLocaleDateString("en-GB")
          : "Not available"
      );

      y += 5;
      addHeading("AI Screening Result");

      addRow("Classification", report.prediction);
      addRow(
        "Model Confidence",
        `${Number(report.confidence || 0).toFixed(2)}%`
      );

      y += 4;
      addHeading("Classification Scores");

      const probabilities = report.probabilities || {};

      addRow("Normal", `${Number(probabilities.normal || 0).toFixed(2)}%`);
      addRow(
        "Pre-cancerous",
        `${Number(probabilities.precancerous || 0).toFixed(2)}%`
      );
      addRow(
        "Cancerous",
        `${Number(probabilities.cancerous || 0).toFixed(2)}%`
      );

      y += 8;
      addHeading("Important Note");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(90, 105, 115);

      const disclaimer =
        "This is an experimental AI screening result, not a medical diagnosis. AI predictions may be incorrect. Clinical examination and appropriate investigations are required for diagnosis. Do not rely on this report alone.";

      const lines = doc.splitTextToSize(disclaimer, 174);
      doc.text(lines, 18, y);

      doc.setFontSize(8);
      doc.setTextColor(140, 150, 160);
      doc.text(
        "ORALSCAN-AI | Experimental screening report",
        105,
        285,
        { align: "center" }
      );

      const filename =
        `ORALSCAN-${report.patientId || "Patient"}-${String(report._id).slice(-6)}.pdf`;

      doc.save(filename);
    } catch (err) {
      console.error("PDF download error:", err);
      window.alert("Unable to download this report.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (report) => {
    const confirmed = window.confirm(
      `Delete this screening report for ${report.patientName || report.patientId}?\n\nThis permanently removes the saved report from the database and the patient's report history.`
    );

    if (!confirmed) return;

    try {
      setBusyId(report._id);

      const token = getToken();

      const response = await fetch(
        `${API_URL}/doctor-report/${report._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to delete report.");
      }

      setReports((current) =>
        current.filter((item) => item._id !== report._id)
      );
    } catch (err) {
      console.error("Delete report error:", err);
      window.alert(err.message || "Unable to delete report.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-semibold text-[#173F59]">
          Recent Screenings
        </h2>
        <button
          onClick={fetchReports}
          className="text-sm font-medium text-[#247AA3] hover:text-[#174C6D]"
        >
          Refresh
        </button>
      </div>

      {loading && (
        <p className="text-sm text-gray-500 py-5">
          Loading screening reports...
        </p>
      )}

      {error && (
        <p className="text-sm text-red-600 py-5">
          {error}
        </p>
      )}

      {!loading && !error && reports.length === 0 && (
        <p className="text-sm text-gray-500 py-5">
          No screening reports available yet.
        </p>
      )}

      {!loading && reports.length > 0 && (
        <div className="space-y-3">
          {reports.map((item) => (
            <ScreeningItem
              key={item._id}
              item={{
                ...item,
                id: item._id,
                date: item.createdAt,
              }}
              onView={() => handleView(item)}
              onDownload={() => handleDownload(item)}
              onDelete={() => handleDelete(item)}
              busy={busyId === item._id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
