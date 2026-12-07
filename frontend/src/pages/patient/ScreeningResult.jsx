
import { useNavigate, useLocation } from "react-router-dom";

export default function PatientScreeningResult() {
  const navigate = useNavigate();
  const location = useLocation();

  const data = location.state || {};

  const patient = data.patient || {};

  const patientId = data.patientId || patient.patientId || "PAT-2342";
  const age = data.age || patient.age || "—";
  const gender = data.gender || patient.gender || "—";
  const lesionSite = data.lesionSite || patient.lesionSite || "—";

  const scanDate =
    data.scanDate ||
    new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const imageUrl = data.imagePreview || data.imageUrl || null;

  const status = data.status || "unknown";
  const isAccepted = status === "accepted";
  const isRejected = status === "rejected";

  // Actual three-category lesion result
  const lesion = data.lesionAnalysis || {};

  const prediction =
    lesion.prediction || data.prediction || "Not available";

  const confidence = Number(
    lesion.confidence ?? data.confidence
  );

  const probabilities =
    lesion.probabilities || data.probabilities || null;

  const hasLesionResult =
    isAccepted &&
    probabilities &&
    ["Normal", "Pre-cancerous", "Cancerous"].every(
      (category) =>
        Number.isFinite(Number(probabilities[category]))
    );

  const categories = [
    {
      name: "Normal",
      color: "#18A879",
      background: "#E8F8F1",
    },
    {
      name: "Pre-cancerous",
      color: "#D18A16",
      background: "#FFF5DF",
    },
    {
      name: "Cancerous",
      color: "#D84B4B",
      background: "#FDECEC",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F2F6FA] text-[#173F59]">

      {/* HEADER */}
      <header className="h-[54px] bg-white border-b border-[#DDE4EA] flex items-center px-7">
        <button
          onClick={() => navigate("/patient")}
          className="text-[#3C7295] text-sm font-medium hover:text-[#174C6D]"
        >
          ← Back
        </button>

        <span className="mx-3 text-gray-300">|</span>

        <h1 className="text-[17px] font-semibold">
          Screening Result
        </h1>
      </header>

      <main className="p-6">
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_255px] gap-5">

          {/* LEFT SECTION */}
          <div>

            {/* RESULT CARD */}
            <section className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm">

              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">

                <div>
                  <p className="text-[12px] tracking-wide text-gray-400 font-medium uppercase">
                    Oral Lesion Screening Result
                  </p>

                  <h1 className="text-[28px] font-semibold text-[#16496B] mt-1">
                    {isAccepted
                      ? hasLesionResult
                        ? prediction
                        : "Oral Image Accepted"
                      : isRejected
                      ? "Image Rejected"
                      : "Screening Unavailable"}
                  </h1>
                </div>

                <div
                  className={`rounded-full px-4 py-2 text-[13px] font-medium whitespace-nowrap ${
                    isAccepted
                      ? "bg-[#DDF7ED] text-[#16845F]"
                      : isRejected
                      ? "bg-[#FDE5E5] text-[#C23D3D]"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {isAccepted
                    ? "✓ Accepted"
                    : isRejected
                    ? "✕ Rejected"
                    : "⚠ Unknown Status"}
                </div>

              </div>

              {/* MESSAGE */}
              <div
                className={`mt-6 rounded-xl p-5 border ${
                  isAccepted
                    ? "bg-[#F0FAF6] border-[#C7EBDD]"
                    : isRejected
                    ? "bg-[#FFF5F5] border-[#F2D0D0]"
                    : "bg-gray-50 border-gray-200"
                }`}
              >
                <p className="text-[14px] font-semibold mb-2">
                  {isAccepted
                    ? "Image validation successful"
                    : isRejected
                    ? "Image validation unsuccessful"
                    : "Unable to retrieve screening status"}
                </p>

                <p className="text-[13px] leading-6 text-gray-600">
                  {data.message ||
                    "Your screening result has been received."}
                </p>
              </div>

              {/* IMAGE GATE */}
              <div className="mt-6">

                <h2 className="text-[12px] font-bold tracking-wide text-gray-400 uppercase mb-4">
                  Stage 1: Image Validation
                </h2>

                <div className="bg-[#F5F8FA] rounded-xl p-4">
                  <p className="text-[12px] text-gray-400 mb-2">
                    Image Gate Status
                  </p>

                  <p className="text-[19px] font-semibold text-[#16496B]">
                    {isAccepted
                      ? "Oral Image Accepted"
                      : isRejected
                      ? "Invalid Image"
                      : "Not Available"}
                  </p>
                </div>

              </div>

              {/* THREE CATEGORY LESION RESULTS */}
              {isAccepted && (
                <div className="mt-7">

                  <h2 className="text-[12px] font-bold tracking-wide text-gray-400 uppercase mb-2">
                    Stage 2: Lesion Classification
                  </h2>

                  <p className="text-[12px] text-gray-500 mb-5">
                    Experimental MobileNetV2 classification results
                  </p>

                  {hasLesionResult ? (
                    <>
                      {/* PREDICTED CATEGORY */}
                      <div className="bg-[#F5F8FA] rounded-xl p-5 mb-5">
                        <p className="text-[12px] text-gray-400 mb-2">
                          Predicted Category
                        </p>

                        <p className="text-[24px] font-bold text-[#16496B]">
                          {prediction}
                        </p>

                        <p className="text-[13px] text-gray-500 mt-2">
                          Model score: {confidence.toFixed(2)}%
                        </p>
                      </div>

                      {/* ALL THREE SCORES */}
                      <div className="space-y-5">

                        {categories.map((category) => {
                          const score = Number(
                            probabilities[category.name]
                          );

                          return (
                            <div key={category.name}>

                              <div className="flex justify-between items-center mb-2">
                                <span className="text-[14px] font-semibold text-[#244B62]">
                                  {category.name}
                                </span>

                                <span className="text-[14px] font-semibold text-[#244B62]">
                                  {score.toFixed(2)}%
                                </span>
                              </div>

                              <div className="h-[11px] bg-[#EDF1F4] rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{
                                    width: `${Math.min(100, Math.max(0, score))}%`,
                                    backgroundColor: category.color,
                                  }}
                                />
                              </div>

                            </div>
                          );
                        })}

                      </div>
                    </>
                  ) : (
                    <div className="rounded-xl bg-[#FFF8E8] border border-[#F1E0B8] p-4">
                      <p className="text-[13px] font-semibold text-[#946414]">
                        Lesion result not received
                      </p>

                      <p className="text-[12px] text-gray-600 mt-2">
                        The oral image passed validation, but the three-category lesion results were not supplied to this page.
                      </p>
                    </div>
                  )}

                </div>
              )}

              {/* UPLOADED IMAGE */}
              <div className="mt-7">

                <p className="text-[13px] text-gray-500 mb-2">
                  Uploaded Image
                </p>

                <div className="relative min-h-[250px] rounded-xl overflow-hidden bg-[#1E2932] border border-[#D7D7D7] flex items-center justify-center">

                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt="Uploaded oral image"
                      className="max-h-[400px] w-full object-contain"
                    />
                  ) : (
                    <div className="text-gray-400 text-sm">
                      No image available
                    </div>
                  )}

                </div>
              </div>

              {/* DISCLAIMER */}
              <div className="mt-6 p-4 bg-[#F5F8FA] rounded-xl border border-[#DDE4EA]">
                <p className="text-[12px] font-semibold text-[#244B62] mb-2">
                  Important Disclaimer
                </p>

                <p className="text-[12px] text-gray-500 leading-5">
                  These are experimental AI classification scores, not
                  clinically validated diagnostic probabilities. The
                  Normal category combines Normal and Variation from
                  Normal dataset classes. This system cannot confirm
                  or rule out oral cancer. Consult a qualified dental
                  professional for clinical assessment.
                </p>
              </div>

            </section>

            {/* WHAT THIS RESULT MEANS */}
            <section className="bg-white rounded-xl border border-[#DDE4EA] mt-5 p-5 shadow-sm">

              <h2 className="text-[13px] font-bold tracking-wide text-gray-600 uppercase mb-3">
                What This Result Means
              </h2>

              <p className="text-[13px] text-gray-500 leading-6">
                {isRejected
                  ? "The Image Gate classified the uploaded image as invalid or non-oral. Please upload a suitable intraoral photograph."
                  : hasLesionResult
                  ? `The experimental lesion classifier predicted ${prediction}. The scores shown above represent the model's three grouped output categories. These results require professional clinical assessment.`
                  : "The uploaded image passed the initial oral image validation stage. Lesion classification results are not available on this page yet."}
              </p>

            </section>

          </div>

          {/* RIGHT SECTION */}
          <aside className="space-y-4">

            {/* PATIENT INFORMATION */}
            <section className="bg-white rounded-xl border border-[#DDE4EA] p-5 shadow-sm">

              <h2 className="text-[12px] font-bold tracking-wide text-gray-400 uppercase mb-4">
                MY INFORMATION
              </h2>

              <InfoRow label="Patient ID" value={patientId} />
              <InfoRow label="Age" value={age === "—" ? "—" : `${age} yrs`} />
              <InfoRow label="Gender" value={gender} />
              <InfoRow label="Lesion Site" value={lesionSite} />
              <InfoRow label="Scan Date" value={scanDate} />

            </section>

            {/* SCREENING INFORMATION */}
            <section className="bg-white rounded-xl border border-[#DDE4EA] p-5 shadow-sm">

              <h2 className="text-[12px] font-bold tracking-wide text-gray-400 uppercase mb-4">
                SCREENING INFO
              </h2>

              <InfoRow label="Analysis" value="Image Based" />
              <InfoRow label="Model" value="MobileNetV2" />
              <InfoRow label="Stages" value="Image Gate + Lesion Classification" />

              <InfoRow
                label="Status"
                value={
                  isAccepted
                    ? "Accepted"
                    : isRejected
                    ? "Rejected"
                    : "Unavailable"
                }
              />

            </section>

            <button
              onClick={() => navigate("/patient/new-screening")}
              className="w-full h-[43px] bg-[#0D4D70] hover:bg-[#093D59] text-white rounded-xl text-sm font-medium transition"
            >
              + New Screening
            </button>

          </aside>

        </div>
      </main>
    </div>
  );
}


function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 mb-3">
      <span className="text-[12px] text-gray-400">
        {label}
      </span>

      <span className="text-[12px] text-[#244B62] font-medium text-right">
        {value}
      </span>
    </div>
  );
}
