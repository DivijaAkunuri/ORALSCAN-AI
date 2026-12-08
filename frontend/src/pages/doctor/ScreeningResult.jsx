
import { useLocation, useNavigate } from "react-router-dom";

const BACKEND_URL = "http://localhost:5000";

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatScore = (value) => {
  if (value === undefined || value === null || value === "") {
    return "—";
  }

  const score = Number(value);

  return Number.isFinite(score) ? `${score.toFixed(2)}%` : "—";
};

const getImageUrl = (imageUrl) => {
  if (!imageUrl) return null;

  if (
    imageUrl.startsWith("http://") ||
    imageUrl.startsWith("https://") ||
    imageUrl.startsWith("blob:")
  ) {
    return imageUrl;
  }

  return `${BACKEND_URL}/${imageUrl.replace(/^\/+/, "")}`;
};

const getGuidance = (prediction) => {
  const value = String(prediction || "").toLowerCase();

  if (value === "normal") {
    return [
      "The AI screening did not identify a concerning category.",
      "Continue routine dental care and follow the clinician's advice.",
      "A Normal AI result does not rule out oral disease.",
      "Any persistent or unusual oral changes should be assessed by a qualified clinician.",
    ];
  }

  if (value.includes("pre-cancer")) {
    return [
      "Arrange an assessment with a dentist or oral medicine specialist.",
      "A clinical examination is needed to evaluate this finding.",
      "Further investigations or a biopsy may be recommended if appropriate.",
      "This AI category does not establish a precancerous diagnosis.",
    ];
  }

  if (value.includes("suspicious")) {
    return [
      "Arrange a timely assessment with a dentist or oral medicine specialist.",
      "A suspicious lesion classification is not a confirmed diagnosis.",
      "The clinician will decide whether further examination or testing is required.",
      "Do not rely on the AI result alone.",
    ];
  }

  if (value.includes("cancer")) {
    return [
      "Seek prompt assessment from a qualified healthcare professional.",
      "A specialist can determine which clinical examinations and investigations are appropriate.",
      "This AI classification does not confirm cancer.",
      "Do not delay professional assessment while relying on this screening result.",
    ];
  }

  return [
    "Please consult a qualified healthcare professional to assess this screening result.",
  ];
};

export default function ScreeningResult() {
  const navigate = useNavigate();
  const location = useLocation();

  const data = location.state || {};

  if (!location.state) {
    return (
      <div className="min-h-screen bg-[#F2F6FA] flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-[#DDE4EA] p-8 max-w-md text-center">
          <h1 className="text-xl font-semibold text-[#16496B]">
            No screening report selected
          </h1>

          <p className="text-sm text-gray-500 mt-3">
            Open a screening from the doctor dashboard to view its saved details.
          </p>

          <button
            onClick={() => navigate("/doctor")}
            className="mt-6 px-5 py-2 bg-[#0D4D70] text-white rounded-lg"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isRejected = data.status === "rejected";

  const patientId =
    data.patientId || data.patient?.patientId || "Not available";

  const age =
    data.age ?? data.patient?.age ?? "Not available";

  const gender =
    data.gender || data.patient?.gender || "Not available";

  const lesionSite =
    data.lesionSite || data.patient?.lesionSite || "Not available";

  const patientName =
    data.patientName || data.patient?.patientName || "Not available";

  const scanDate = formatDate(
    data.createdAt || data.scanDate
  );

  // Prefer the temporary browser preview for rejected images.
  const imageUrl =
    data.imagePreview || getImageUrl(data.imageUrl);

  // Rejected image screen: matches the Patient rejection layout.
  if (isRejected) {
    return (
      <div className="min-h-screen bg-[#F2F6FA] text-[#173F59]">
        <header className="h-[60px] bg-white border-b border-[#DDE4EA] flex items-center px-7">
          <button
            onClick={() => navigate("/doctor")}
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
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr_0.9fr] gap-5 items-stretch">

            {/* LEFT: IMAGE REJECTION MESSAGE */}
            <section className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm min-h-[560px]">
              <div className="bg-red-50 border border-red-200 rounded-xl p-5">
                <h2 className="text-base font-bold text-red-700">
                  Image Rejected
                </h2>

                <p className="text-sm text-gray-600 mt-3">
                  {data.message || "Please upload a clear intraoral image."}
                </p>
              </div>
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
                    alt="Rejected uploaded image"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <p className="text-gray-400 text-sm">
                    No uploaded image available
                  </p>
                )}
              </div>
            </section>

            {/* RIGHT: PATIENT INFORMATION */}
            <aside className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm min-h-[560px]">
              <h2 className="text-[13px] font-bold tracking-wide text-gray-400 uppercase mb-8">
                Patient Information
              </h2>

              <InfoRow
                label="Patient Name"
                value={patientName}
              />

              <InfoRow
                label="Patient ID"
                value={patientId}
              />

              <InfoRow
                label="Age"
                value={
                  age === "Not available" ? age : `${age} yrs`
                }
              />

              <InfoRow
                label="Gender"
                value={gender}
              />

              <InfoRow
                label="Lesion Site"
                value={lesionSite}
              />

              <InfoRow
                label="Scan Date"
                value={scanDate}
              />

              <InfoRow
                label="Report ID"
                value="Not available"
              />

              <button
                onClick={() => navigate("/doctor/new-screening")}
                className="w-full h-[46px] mt-7 bg-[#0D4D70] hover:bg-[#093D59] text-white rounded-lg text-sm font-medium transition"
              >
                + New Screening
              </button>
            </aside>
          </div>

          {/* DISCLAIMER */}
          <section className="mt-5 bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm min-h-[110px]">
            <p className="text-[13px] font-bold text-[#244B62] mb-3">
              Important Disclaimer
            </p>

            <p className="text-[12px] text-gray-500 leading-6">
              This result is generated by a trained model to provide an
              initial screening only. It is not a medical diagnosis. The
              result may not always be accurate, so please do not rely on it
              alone. If you notice any unusual changes in the mouth, consult
              a qualified dentist or doctor for proper examination and advice.
            </p>
          </section>
        </main>
      </div>
    );
  }

  // Existing successful screening result.
  const prediction = data.prediction || "Not available";
  const probabilities = data.probabilities || {};

  const normal =
    probabilities.normal ?? probabilities.Normal;

  const precancerous =
    probabilities.precancerous ??
    probabilities["Pre-cancerous"];

  const cancerous =
    probabilities.cancerous ?? probabilities.Cancerous;

  const scores = [
    {
      label: "Normal",
      value: normal,
      color: "bg-[#18A77C]",
      textColor: "text-[#13845F]",
    },
    {
      label: "Pre-cancerous",
      value: precancerous,
      color: "bg-[#F5A000]",
      textColor: "text-[#B36A00]",
    },
    {
      label: "Cancerous",
      value: cancerous,
      color: "bg-[#ED4A4A]",
      textColor: "text-[#D62F2F]",
    },
  ];

  const guidance = getGuidance(prediction);

  const categoryColor =
    prediction.toLowerCase() === "normal"
      ? "bg-[#E9F9F0] text-[#16834F]"
      : prediction.toLowerCase().includes("cancer")
      ? "bg-[#FDECEC] text-[#C73535]"
      : "bg-[#FFF4DF] text-[#A66B0A]";

  return (
    <div className="min-h-screen bg-[#F2F6FA] text-[#173F59]">
      <header className="h-[54px] bg-white border-b border-[#DDE4EA] flex items-center px-7">
        <button
          onClick={() => navigate(-1)}
          className="text-[#3C7295] text-sm font-medium hover:text-[#174C6D]"
        >
          ← Back
        </button>

        <span className="mx-3 text-gray-300">|</span>

        <h1 className="text-[17px] font-semibold">
          Screening Result
        </h1>
      </header>

      <main className="p-5 md:p-7">
        <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.9fr_0.85fr] gap-5 items-stretch">

          {/* LEFT: CLASSIFICATION AND CONFIDENCE */}
          <section className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm">
            <p className="text-[12px] tracking-wide text-gray-400 font-semibold uppercase">
              Predicted Category
            </p>

            <div className="mt-3">
              <span className={`inline-block px-4 py-2 rounded-lg text-[16px] font-semibold ${categoryColor}`}>
                {prediction}
              </span>
            </div>

            <div className="mt-7 rounded-xl bg-[#F3F8F9] p-5">
              <p className="text-[13px] text-gray-500">
                Confidence Score
              </p>

              <h2 className="text-[34px] font-bold text-[#16496B] mt-2">
                {formatScore(data.confidence)}
              </h2>
            </div>

            <div className="mt-9">
              <h2 className="text-[14px] font-bold text-[#244B62] mb-7">
                Classification
              </h2>

              <div className="space-y-9">
                {scores.map((score) => {
                  const numericScore = Number(score.value);

                  const validScore =
                    score.value !== undefined &&
                    score.value !== null &&
                    Number.isFinite(numericScore)
                      ? Math.min(100, Math.max(0, numericScore))
                      : 0;

                  return (
                    <div key={score.label}>
                      <div className="flex justify-between items-center text-[13px] mb-3">
                        <span className="font-semibold text-[#244B62]">
                          {score.label}
                        </span>

                        <span className={`font-semibold ${score.textColor}`}>
                          {formatScore(score.value)}
                        </span>
                      </div>

                      <div className="h-[13px] bg-[#EDF1F4] rounded-full overflow-hidden">
                        <div
                          className={`h-full ${score.color} rounded-full`}
                          style={{ width: `${validScore}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* MIDDLE: UPLOADED IMAGE */}
          <section className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm">
            <h2 className="text-[14px] font-bold text-[#244B62] mb-5">
              Uploaded Image
            </h2>

            <div className="w-full h-[420px] rounded-xl overflow-hidden bg-[#1D2A32] flex items-center justify-center">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Uploaded oral screening"
                  className="w-full h-full object-contain"
                  onError={(event) => {
                    console.error(
                      "Unable to load screening image:",
                      event.currentTarget.src
                    );
                    event.currentTarget.style.display = "none";
                    event.currentTarget.nextSibling.style.display = "flex";
                  }}
                />
              ) : null}

              <div
                className="text-center text-gray-300 text-sm p-5"
                style={{ display: imageUrl ? "none" : "flex" }}
              >
                No uploaded image available
              </div>
            </div>

            <p className="text-[11px] text-gray-400 mt-3">
              Original image saved with this screening report.
            </p>
          </section>

          {/* RIGHT: PATIENT INFORMATION */}
          <section className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm">
            <h2 className="text-[13px] font-bold tracking-wide text-gray-400 uppercase mb-7">
              Patient Information
            </h2>

            <InfoRow
              label="Patient Name"
              value={patientName}
            />

            <InfoRow
              label="Patient ID"
              value={patientId}
            />

            <InfoRow
              label="Age"
              value={
                age !== "Not available" ? `${age} yrs` : age
              }
            />

            <InfoRow
              label="Gender"
              value={gender}
            />

            <InfoRow
              label="Lesion Site"
              value={lesionSite}
            />

            <InfoRow
              label="Scan Date"
              value={scanDate}
            />

            <InfoRow
              label="Report ID"
              value={
                data.scanId
                  ? String(data.scanId).slice(-8)
                  : data._id
                  ? String(data._id).slice(-8)
                  : "Not available"
              }
            />

            <button
              onClick={() => navigate("/doctor/new-screening")}
              className="w-full h-[49px] mt-8 bg-[#0D4D70] hover:bg-[#093D59] text-white rounded-xl text-sm font-semibold transition"
            >
              + New Screening
            </button>
          </section>
        </div>

        {/* DISCLAIMER */}
        <section className="bg-white rounded-xl border border-[#DDE4EA] mt-5 p-6 shadow-sm">
          <h2 className="text-[13px] font-bold text-[#244B62] mb-4">
            Important Disclaimer
          </h2>

          <p className="text-[12px] leading-6 text-gray-500">
            This result is generated by an experimental AI screening model
            for initial screening only. It is not a medical diagnosis.
            Predictions may be inaccurate and should not be relied upon
            alone. Clinical examination and appropriate investigations
            by a qualified healthcare professional are required for diagnosis.
          </p>
        </section>

        {/* SUGGESTED NEXT STEPS */}
        <section className="bg-white rounded-xl border border-[#DDE4EA] mt-5 p-6 shadow-sm">
          <h2 className="text-[13px] font-bold tracking-wide text-gray-600 uppercase mb-3">
            Suggested Next Steps
          </h2>

          {guidance.map((item, index) => (
            <Recommendation key={index} text={item} />
          ))}
        </section>
      </main>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-4 border-b border-gray-100 last:border-b-0">
      <span className="text-[12px] text-gray-400">
        {label}
      </span>

      <span className="text-[12px] text-[#244B62] font-semibold text-right break-all">
        {value}
      </span>
    </div>
  );
}

function Recommendation({ text }) {
  return (
    <div className="flex gap-3 items-start py-3 border-b last:border-b-0 border-gray-100">
      <span className="w-[7px] h-[7px] rounded-full bg-[#247AA3] mt-[6px] flex-shrink-0" />

      <p className="text-[13px] text-gray-500 leading-5">
        {text}
      </p>
    </div>
  );
}
