
import { useNavigate, useLocation } from "react-router-dom";

export default function PatientScreeningResult() {
  const navigate = useNavigate();
  const location = useLocation();

  const data = location.state || {};
  const patient = data.patient || {};
  const lesion = data.lesionAnalysis || {};

  // PATIENT INFORMATION
  const patientId = data.patientId || patient.patientId || "—";
  const age = data.age || patient.age || "—";
  const gender = data.gender || patient.gender || "—";
  const lesionSite = data.lesionSite || patient.lesionSite || "—";

  const scanDate = new Date(
    data.createdAt || data.scanDate || Date.now()
  ).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // SCREENING RESULT
  const status = data.status || "unknown";
  const isAccepted = status === "accepted";
  const isRejected = status === "rejected";

  const prediction =
    lesion.prediction || data.prediction || "Not available";

  const confidenceValue = Number(
    lesion.confidence ?? data.confidence
  );

  const confidence = Number.isFinite(confidenceValue)
    ? confidenceValue
    : 0;

  const probabilities =
    lesion.probabilities || data.probabilities || {};

  const hasLesionResult =
    isAccepted &&
    ["Normal", "Pre-cancerous", "Cancerous"].every(
      (category) =>
        probabilities[category] !== undefined &&
        probabilities[category] !== null &&
        Number.isFinite(Number(probabilities[category]))
    );

  // IMAGE
  const imageUrl = data.imagePreview || data.imageUrl || null;

  // CLASSIFICATION COLORS
  const categories = [
    {
      name: "Normal",
      color: "#18A879",
      text: "text-green-700",
    },
    {
      name: "Pre-cancerous",
      color: "#D18A16",
      text: "text-amber-700",
    },
    {
      name: "Cancerous",
      color: "#D84B4B",
      text: "text-red-700",
    },
  ];

  const resultColor =
    prediction === "Normal"
      ? "bg-green-50 text-green-700"
      : prediction === "Pre-cancerous"
      ? "bg-amber-50 text-amber-700"
      : prediction === "Cancerous"
      ? "bg-red-50 text-red-700"
      : "bg-gray-100 text-gray-600";

  return (
    <div className="min-h-screen bg-[#F2F6FA] text-[#173F59]">

      {/* HEADER */}
      <header className="h-[60px] bg-white border-b border-[#DDE4EA] flex items-center px-7">
        <button
          onClick={() => navigate("/patient")}
          className="text-[#3C7295] text-sm font-medium hover:text-[#174C6D]"
        >
          ← Back
        </button>

        <span className="mx-3 text-gray-300">|</span>

        <h1 className="text-[18px] font-semibold">
          Screening Result
        </h1>
      </header>

      <main className="p-5 md:p-7">

        {/* THREE TALLER COLUMNS */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr_0.9fr] gap-5 items-stretch">

          {/* LEFT: CLASSIFICATION */}
          <section className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm min-h-[560px]">

            {hasLesionResult ? (
              <>
                {/* PREDICTED CATEGORY */}
                <div className="mb-7">
                  <p className="text-[12px] tracking-wide text-gray-400 font-semibold uppercase">
                    Predicted Category
                  </p>

                  <span
                    className={`inline-block mt-3 px-4 py-2 rounded-lg text-base font-bold ${resultColor}`}
                  >
                    {prediction}
                  </span>
                </div>

                {/* MODEL SCORE */}
                <div className="bg-[#F5F8FA] rounded-lg p-5 mt-5 mb-8">
                  <p className="text-[13px] text-gray-500">
                    Confidence Score
                  </p>

                  <p className="text-[32px] font-bold text-[#16496B] mt-2">
                    {confidence.toFixed(2)}%
                  </p>
                </div>

                {/* CLASSIFICATION GRAPHS */}
                <div className="mt-7">
                  <h2 className="text-[14px] font-bold text-[#244B62] mb-7">
                    Classification
                  </h2>

                  <div className="space-y-9">

                    {categories.map((category) => {
                      const score = Math.min(
                        100,
                        Math.max(
                          0,
                          Number(probabilities[category.name])
                        )
                      );

                      return (
                        <div key={category.name}>

                          <div className="flex justify-between items-center mb-3">
                            <span className="text-[13px] font-semibold text-[#244B62]">
                              {category.name}
                            </span>

                            <span className={`text-[13px] font-semibold ${category.text}`}>
                              {score.toFixed(2)}%
                            </span>
                          </div>

                          <div className="h-[13px] bg-[#EDF1F4] rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${score}%`,
                                backgroundColor: category.color,
                              }}
                            />
                          </div>

                        </div>
                      );
                    })}

                  </div>
                </div>
              </>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-xl p-5">
                <h2 className="text-base font-bold text-red-700">
                  {isRejected
                    ? "Image Rejected"
                    : "Screening Result Unavailable"}
                </h2>

                <p className="text-sm text-gray-600 mt-3">
                  {data.message ||
                    "A classification result could not be displayed."}
                </p>
              </div>
            )}

          </section>

          {/* MIDDLE: UPLOADED IMAGE */}
          <section className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm min-h-[560px]">

            <h2 className="text-[14px] font-bold text-[#244B62] mb-5">
              Uploaded Image
            </h2>

            <div className="rounded-lg overflow-hidden bg-[#1E2932] h-[420px] flex items-center justify-center">

              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Uploaded oral image"
                  className="w-full h-full object-contain"
                />
              ) : (
                <p className="text-gray-400 text-sm">
                  No image available
                </p>
              )}

            </div>

          </section>

          {/* RIGHT: PATIENT INFORMATION */}
          <aside className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm min-h-[560px]">

            <h2 className="text-[13px] font-bold tracking-wide text-gray-400 uppercase mb-8">
              MY INFORMATION
            </h2>

            <InfoRow label="Patient ID" value={patientId} />
            <InfoRow
              label="Age"
              value={age === "—" ? "—" : `${age} yrs`}
            />
            <InfoRow label="Gender" value={gender} />
            <InfoRow label="Lesion Site" value={lesionSite} />
            <InfoRow label="Scan Date" value={scanDate} />

            <button
              onClick={() => navigate("/patient/new-screening")}
              className="w-full h-[46px] mt-7 bg-[#0D4D70] hover:bg-[#093D59] text-white rounded-lg text-sm font-medium transition"
            >
              + New Screening
            </button>

          </aside>

        </div>

        {/* FULL WIDTH DISCLAIMER */}
        <section className="mt-5 bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm min-h-[110px]">

          <p className="text-[13px] font-bold text-[#244B62] mb-3">
            Important Disclaimer
          </p>

          <p className="text-[12px] text-gray-500 leading-6">
           This result is generated by a trained model to provide an initial screening only. It is not a medical diagnosis. The result may not always be accurate, so please do not rely on it alone. If you notice any unusual changes in your mouth, consult a qualified dentist or doctor for proper examination and advice.
</p>
        </section>

      </main>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-3 mb-6 pb-5 border-b border-gray-100">
      <span className="text-[12px] text-gray-400">
        {label}
      </span>

      <span className="text-[13px] text-[#244B62] font-semibold text-right break-words">
        {value}
      </span>
    </div>
  );
}
