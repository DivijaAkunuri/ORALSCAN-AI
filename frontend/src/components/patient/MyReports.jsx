
import { useEffect, useState } from "react";
import { Download, Eye, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";

const API_URL = "http://localhost:5000/api/upload/my-stats";
const BACKEND_URL = "http://localhost:5000";

export default function MyReports() {
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const user = JSON.parse(
          localStorage.getItem("user") || "null"
        );

        const token =
          user?.token || localStorage.getItem("token");

        if (!token) {
          throw new Error("Please sign in again.");
        }

        const response = await fetch(API_URL, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || "Unable to load reports."
          );
        }

        setReports(result.reports || []);
      } catch (err) {
        console.error("Reports loading error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const getToken = () => {
    const user = JSON.parse(
      localStorage.getItem("user") || "null"
    );

    return user?.token || localStorage.getItem("token");
  };

  // OPEN A PREVIOUSLY SAVED SCREENING
  const viewReport = async (report) => {
    try {
      setViewingId(report._id);

      const token = getToken();

      if (!token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch(
        `${BACKEND_URL}/api/upload/${report._id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to open this screening."
        );
      }

      const saved = result.report;

      if (!saved) {
        throw new Error("Screening report was not found.");
      }

      const probabilities = {
        Normal: Number(saved.probabilities?.normal ?? 0),
        "Pre-cancerous": Number(
          saved.probabilities?.precancerous ?? 0
        ),
        Cancerous: Number(
          saved.probabilities?.cancerous ?? 0
        ),
      };

      const imageUrl = saved.imageUrl
        ? saved.imageUrl.startsWith("http")
          ? saved.imageUrl
          : `${BACKEND_URL}${saved.imageUrl}`
        : null;

      navigate("/patient/screening-result", {
        state: {
          status: "accepted",
          prediction: saved.prediction,
          confidence: saved.confidence,
          probabilities,

          lesionAnalysis: {
            prediction: saved.prediction,
            confidence: saved.confidence,
            probabilities,
          },

          patientId: saved.patientId,

          patient: {
            patientId: saved.patientId,
            patientName: saved.patientName,
            email: saved.email,
            age: saved.age,
            gender: saved.gender,
            lesionSite: saved.lesionSite,
          },

          age: saved.age,
          gender: saved.gender,
          lesionSite: saved.lesionSite,

          imageUrl,
          createdAt: saved.createdAt,
          scanId: saved._id,
        },
      });
    } catch (err) {
      console.error("Opening screening error:", err);
      window.alert(
        err.message || "Unable to open this screening."
      );
    } finally {
      setViewingId(null);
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

  // CATEGORY-SPECIFIC MEDICAL GUIDANCE
  const getRecommendation = (prediction) => {
    if (prediction === "Normal") {
      return [
        "The AI screening did not identify a concerning category.",
        "Continue regular dental check-ups.",
        "If you notice any unusual changes in your mouth, consult a dentist.",
        "Repeat screening as advised by your healthcare professional.",
        "A Normal AI result does not rule out oral disease.",
      ];
    }

    if (prediction === "Pre-cancerous") {
      return [
        "Please arrange a prompt appointment with a dentist or oral medicine specialist.",
        "A professional examination is important to understand this finding.",
        "Your doctor may recommend further tests or a biopsy if appropriate.",
        "Follow your doctor's advice about monitoring and follow-up.",
        "Do not rely on the AI result alone.",
      ];
    }

    if (prediction === "Cancerous") {
      return [
        "Please seek an urgent appointment with a qualified doctor.",
        "An oral medicine specialist or oral and maxillofacial surgeon can assess the finding.",
        "Your doctor can arrange appropriate investigations and refer you to an oncologist if needed.",
        "Do not delay seeking medical attention.",
        "This AI result does not confirm cancer. A clinical examination and appropriate tests are needed.",
      ];
    }

    return [
      "Please consult a qualified healthcare professional for assessment.",
    ];
  };

  // LOAD IMAGE AS BASE64 FOR PDF
  const loadImage = async (imageUrl) => {
    const response = await fetch(imageUrl);

    if (!response.ok) {
      throw new Error("Unable to retrieve the uploaded image.");
    }

    const blob = await response.blob();

    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onloadend = () => resolve(reader.result);
      reader.onerror = () =>
        reject(
          new Error("Unable to process the uploaded image.")
        );

      reader.readAsDataURL(blob);
    });
  };

  // DRAW A CLASSIFICATION SCORE BAR
  const drawScoreBar = (doc, label, score, y, color) => {
    const safeScore = Math.min(
      100,
      Math.max(0, Number(score) || 0)
    );

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(45, 65, 80);
    doc.text(label, 20, y);

    doc.text(`${safeScore.toFixed(2)}%`, 190, y, {
      align: "right",
    });

    doc.setFillColor(235, 240, 244);
    doc.roundedRect(20, y + 4, 170, 7, 3, 3, "F");

    doc.setFillColor(...color);

    if (safeScore > 0) {
      doc.roundedRect(
        20,
        y + 4,
        (170 * safeScore) / 100,
        7,
        3,
        3,
        "F"
      );
    }
  };

  // GENERATE PDF
  const downloadReport = async (report) => {
    try {
      setDownloadingId(report._id);

      const user = JSON.parse(
        localStorage.getItem("user") || "null"
      );

      const patientName =
        report.patientName || user?.name || "Patient";

      const doc = new jsPDF("p", "mm", "a4");

      const pageWidth = 210;
      const pageHeight = 297;

      const prediction = report.prediction || "Not available";

      const colors = {
        Normal: [24, 168, 121],
        "Pre-cancerous": [209, 138, 22],
        Cancerous: [216, 75, 75],
      };

      const resultColor =
        colors[prediction] || [90, 110, 125];

      // HEADER
      doc.setFillColor(13, 77, 112);
      doc.rect(0, 0, pageWidth, 35, "F");

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(21);
      doc.text("ORALSCAN-AI", 20, 17);

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text("PATIENT SCREENING REPORT", 20, 25);

      doc.setFontSize(9);
      doc.text(
        `Report ID: ${String(report._id).slice(-12)}`,
        190,
        24,
        { align: "right" }
      );

      // PATIENT INFORMATION
      let y = 47;

      doc.setTextColor(23, 63, 89);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("Patient Information", 20, y);

      y += 10;

      const patientDetails = [
        ["Patient Name", patientName],
        ["Patient ID", report.patientId || "—"],
        ["Age", report.age ? `${report.age} years` : "—"],
        ["Gender", report.gender || "—"],
        ["Lesion Site", report.lesionSite || "—"],
        ["Screening Date", formatDate(report.createdAt)],
      ];

      doc.setFontSize(10);

      patientDetails.forEach(([label, value], index) => {
        const x = index % 2 === 0 ? 20 : 112;
        const rowY = y + Math.floor(index / 2) * 13;

        doc.setFont("helvetica", "normal");
        doc.setTextColor(110, 125, 135);
        doc.text(label, x, rowY);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(35, 65, 82);
        doc.text(String(value), x, rowY + 5);
      });

      y += 47;

      // UPLOADED IMAGE
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(23, 63, 89);
      doc.text("Uploaded Oral Image", 20, y);

      y += 7;

      const imageUrl = report.imageUrl
        ? report.imageUrl.startsWith("http")
          ? report.imageUrl
          : `${BACKEND_URL}${report.imageUrl}`
        : null;

      if (imageUrl) {
        try {
          const imageData = await loadImage(imageUrl);

          const imageFormat = imageData.startsWith(
            "data:image/png"
          )
            ? "PNG"
            : "JPEG";

          doc.addImage(
            imageData,
            imageFormat,
            20,
            y,
            85,
            55,
            undefined,
            "FAST"
          );
        } catch (imageError) {
          console.error("PDF image error:", imageError);

          doc.setFontSize(9);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(180, 70, 70);
          doc.text(
            "Uploaded image could not be retrieved.",
            20,
            y + 10
          );
        }
      } else {
        doc.setFontSize(9);
        doc.text("No image available.", 20, y + 10);
      }

      y += 67;

      // AI RESULT
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(23, 63, 89);
      doc.text("AI Screening Result", 20, y);

      y += 10;

      doc.setFillColor(...resultColor);
      doc.roundedRect(20, y - 6, 170, 14, 3, 3, "F");

      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text(`Predicted Category: ${prediction}`, 25, y + 3);

      y += 20;

      doc.setTextColor(35, 65, 82);
      doc.setFontSize(11);
      doc.text(
        `Model Score: ${Number(report.confidence || 0).toFixed(2)}%`,
        20,
        y
      );

      y += 13;

      // CLASSIFICATION GRAPH
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Classification Scores", 20, y);

      y += 10;

      const probabilities = report.probabilities || {};

      drawScoreBar(
        doc,
        "Normal",
        probabilities.normal,
        y,
        [24, 168, 121]
      );

      y += 23;

      drawScoreBar(
        doc,
        "Pre-cancerous",
        probabilities.precancerous,
        y,
        [209, 138, 22]
      );

      y += 23;

      drawScoreBar(
        doc,
        "Cancerous",
        probabilities.cancerous,
        y,
        [216, 75, 75]
      );

      y += 24;

      // MEDICAL RECOMMENDATIONS
      if (y > 225) {
        doc.addPage();
        y = 25;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(23, 63, 89);
      doc.text("Suggested Next Steps", 20, y);

      y += 9;

      const recommendations = getRecommendation(prediction);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(55, 75, 88);

      recommendations.forEach((recommendation) => {
        const lines = doc.splitTextToSize(
          `- ${recommendation}`,
          165
        );

        if (y + lines.length * 5 > 270) {
          doc.addPage();
          y = 25;
        }

        doc.text(lines, 22, y);
        y += lines.length * 5 + 3;
      });

      // DISCLAIMER
      if (y + 30 > pageHeight - 12) {
        doc.addPage();
        y = 25;
      }

      y += 5;

      doc.setDrawColor(210, 220, 226);
      doc.line(20, y, 190, y);

      y += 9;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(23, 63, 89);
      doc.text("Important Disclaimer", 20, y);

      y += 7;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(95, 110, 120);

      const disclaimer =
        "This result is generated by an AI system and is meant for an initial screening only. It is not a medical diagnosis and may not always be accurate. Please do not rely on it alone. If you notice any unusual changes in your mouth, consult a qualified dentist or doctor for proper examination and advice.";

      const disclaimerLines = doc.splitTextToSize(
        disclaimer,
        170
      );

      doc.text(disclaimerLines, 20, y);

      // FOOTER ON EVERY PAGE
      const totalPages = doc.getNumberOfPages();

      for (let page = 1; page <= totalPages; page++) {
        doc.setPage(page);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(145, 155, 165);

        doc.text(
          "ORALSCAN-AI | Experimental screening report - Not a medical diagnosis",
          105,
          289,
          { align: "center" }
        );

        doc.text(
          `Page ${page} of ${totalPages}`,
          190,
          294,
          { align: "right" }
        );
      }

      const filename =
        `ORALSCAN-Report-${report.patientId || "Patient"}-${String(report._id).slice(-6)}.pdf`;

      doc.save(filename);

    } catch (err) {
      console.error("PDF generation error:", err);
      window.alert(
        err.message || "Unable to generate the PDF report."
      );
    } finally {
      setDownloadingId(null);
    }
  };
  const deleteReport = async (report) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this screening report and its uploaded image?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(report._id);

      const token = getToken();

      if (!token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch(
        `${BACKEND_URL}/api/upload/${report._id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to delete this report."
        );
      }

      setReports((previousReports) =>
        previousReports.filter(
          (item) => item._id !== report._id
        )
      );

      window.alert("Screening report deleted successfully.");
    } catch (err) {
      console.error("Delete report error:", err);
      window.alert(err.message || "Unable to delete report.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6">
      <h2 className="text-xl font-bold mb-6">
        My Reports
      </h2>

      {loading && (
        <p className="text-gray-500 py-4">
          Loading your reports...
        </p>
      )}

      {error && (
        <p className="text-red-600 text-sm py-4">
          {error}
        </p>
      )}

      {!loading && !error && reports.length === 0 && (
        <p className="text-gray-500 py-4">
          No screening reports available yet.
        </p>
      )}

      {!loading && !error && reports.map((report) => (
        <div
          key={report._id}
          className="flex justify-between items-center py-4 border-b"
        >
          <div>
            <h3 className="font-medium">
              {formatDate(report.createdAt)}
            </h3>

            <span
              className={`inline-block mt-1 px-3 py-1 rounded-full text-xs font-medium ${report.prediction === "Normal"
                  ? "bg-green-100 text-green-700"
                  : report.prediction === "Pre-cancerous"
                    ? "bg-yellow-100 text-yellow-700"
                    : report.prediction === "Cancerous"
                      ? "bg-red-100 text-red-700"
                      : "bg-gray-100 text-gray-600"
                }`}
            >
              {report.prediction}
            </span>
          </div>

          <div className="flex items-center gap-4">

            {/* VIEW SCREENING */}
            <button
              type="button"
              onClick={() => viewReport(report)}
              disabled={
                viewingId === report._id ||
                downloadingId === report._id ||
                deletingId === report._id
              }
              title="View screening result"
              aria-label="View screening result"
              className="text-[#0D4D70] hover:text-[#093D59] disabled:text-gray-400 transition"
            >
              {viewingId === report._id ? (
                <span className="text-xs">Opening...</span>
              ) : (
                <Eye size={20} />
              )}
            </button>

            {/* DOWNLOAD PDF */}
            <button
              type="button"
              onClick={() => downloadReport(report)}
              disabled={
                downloadingId === report._id ||
                viewingId === report._id ||
                deletingId === report._id
              }
              title="Download screening PDF"
              aria-label="Download screening PDF"
              className="text-[#0D4D70] hover:text-[#093D59] disabled:text-gray-400 transition"
            >
              {downloadingId === report._id ? (
                <span className="text-xs">Preparing...</span>
              ) : (
                <Download size={20} />
              )}
            </button>

            {/* DELETE REPORT */}
            <button
              type="button"
              onClick={() => deleteReport(report)}
              disabled={
                deletingId === report._id ||
                viewingId === report._id ||
                downloadingId === report._id
              }
              title="Delete screening report"
              aria-label="Delete screening report"
              className="text-red-500 hover:text-red-700 disabled:text-gray-400 transition"
            >
              {deletingId === report._id ? (
                <span className="text-xs">Deleting...</span>
              ) : (
                <Trash2 size={20} />
              )}
            </button>

          </div>
        </div>
      ))}
    </div>
  );
}
