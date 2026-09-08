import { useNavigate, useLocation } from "react-router-dom";

export default function PatientScreeningResult() {

  const navigate = useNavigate();
  const location = useLocation();

  const data = location.state || {};

  const patientId = data.patientId || "PAT-2342";
  const age = data.age || "45";
  const gender = data.gender || "Male";
  const lesionSite = data.lesionSite || "Buccal Mucosa";

  const scanDate =
    data.scanDate ||
    new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const imageUrl = data.imageUrl || null;


  /*
    TEMPORARY FRONTEND VALUES.

    These will later come from your trained AI model.
  */

  const probabilities = {
    precancerous: 78.4,
    normal: 14.2,
    cancerous: 7.4,
  };

  const classification = "Pre-cancerous Lesion";
  const risk = "Moderate Risk";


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

        <span className="mx-3 text-gray-300">
          |
        </span>

        <h1 className="text-[17px] font-semibold">
          Screening Result
        </h1>

      </header>


      {/* MAIN */}
      <main className="p-6">

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_255px] gap-5">


          {/* ================= LEFT ================= */}

          <div>

            <section className="bg-white rounded-xl border border-[#DDE4EA] p-6 shadow-sm">

              {/* Title */}
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">

                <div>

                  <p className="text-[12px] tracking-wide text-gray-400 font-medium uppercase">
                    Screening Result
                  </p>

                  <h1 className="text-[28px] font-semibold text-[#16496B] mt-1">
                    {classification}
                  </h1>

                </div>


                {/* Risk */}
                <div className="bg-[#FFF3C6] text-[#8A6422] rounded-full px-4 py-2 text-[13px] font-medium whitespace-nowrap">
                  ⚠ {risk}
                </div>

              </div>


              {/* ================= PROBABILITY ================= */}

              <div className="mt-6 space-y-4">


                {/* Pre-cancerous */}

                <div>

                  <div className="flex justify-between text-[13px] text-gray-500 mb-2">

                    <span>
                      Pre-cancerous
                    </span>

                    <span>
                      {probabilities.precancerous}%
                    </span>

                  </div>

                  <div className="h-[9px] bg-[#EDF1F4] rounded-full overflow-hidden">

                    <div
                      className="h-full bg-[#F5A000] rounded-full"
                      style={{
                        width: `${probabilities.precancerous}%`,
                      }}
                    />

                  </div>

                </div>


                {/* Normal */}

                <div>

                  <div className="flex justify-between text-[13px] text-gray-500 mb-2">

                    <span>
                      Normal
                    </span>

                    <span>
                      {probabilities.normal}%
                    </span>

                  </div>

                  <div className="h-[9px] bg-[#EDF1F4] rounded-full overflow-hidden">

                    <div
                      className="h-full bg-[#18B487] rounded-full"
                      style={{
                        width: `${probabilities.normal}%`,
                      }}
                    />

                  </div>

                </div>


                {/* Cancerous */}

                <div>

                  <div className="flex justify-between text-[13px] text-gray-500 mb-2">

                    <span>
                      Cancerous
                    </span>

                    <span>
                      {probabilities.cancerous}%
                    </span>

                  </div>

                  <div className="h-[9px] bg-[#EDF1F4] rounded-full overflow-hidden">

                    <div
                      className="h-full bg-[#ED4A4A] rounded-full"
                      style={{
                        width: `${probabilities.cancerous}%`,
                      }}
                    />

                  </div>

                </div>

              </div>


              {/* ================= IMAGE ================= */}

              <div className="mt-5">

                <p className="text-[13px] text-gray-500 mb-2">
                  Image Analysis — Highlighted suspicious region
                </p>


                <div className="relative h-[250px] rounded-xl overflow-hidden bg-[#1E1007] border border-[#D7D7D7]">


                  {imageUrl ? (

                    <>

                      {/* Actual uploaded image */}

                      <img
                        src={imageUrl}
                        alt="Uploaded oral lesion"
                        className="absolute inset-0 w-full h-full object-contain bg-black"
                      />


                      {/* Temporary heatmap */}

                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            "radial-gradient(ellipse 28% 35% at 50% 48%, rgba(255,0,0,0.62) 0%, rgba(255,70,0,0.42) 25%, rgba(255,190,0,0.16) 45%, transparent 70%)",
                        }}
                      />


                      {/* Suspicious region */}

                      <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-[230px] h-[105px] rounded-[50%] border-2 border-dashed border-yellow-300 opacity-80" />


                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/45 px-3 py-1 rounded text-[11px] text-white">
                        Suspicious region
                      </div>


                      {/* Legend */}

                      <div className="absolute bottom-3 right-4 flex items-center gap-2">

                        <span className="text-[9px] text-white">
                          Low
                        </span>

                        <div
                          className="w-[115px] h-[9px] rounded"
                          style={{
                            background:
                              "linear-gradient(to right, #143cff, #00e86b, #ffe600, #ff0000)",
                          }}
                        />

                        <span className="text-[9px] text-white">
                          High
                        </span>

                      </div>

                    </>

                  ) : (

                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
                      No image available
                    </div>

                  )}

                </div>

              </div>

            </section>


            {/* ================= WHAT THIS MEANS ================= */}

            <section className="bg-white rounded-xl border border-[#DDE4EA] mt-5 p-5 shadow-sm">

              <h2 className="text-[13px] font-bold tracking-wide text-gray-600 uppercase mb-3">
                What This Result Means
              </h2>

              <p className="text-[13px] text-gray-500 leading-6">
                The screening system has identified features that may be
                associated with a pre-cancerous oral lesion. This result is
                only a preliminary screening indication and cannot confirm
                cancer or any other diagnosis.
              </p>

            </section>


            {/* ================= RECOMMENDATIONS ================= */}

            <section className="bg-white rounded-xl border border-[#DDE4EA] mt-5 p-5 shadow-sm">

              <h2 className="text-[13px] font-bold tracking-wide text-gray-600 uppercase mb-4">
                Recommended Next Steps
              </h2>


              <Recommendation
                color="bg-[#F2A900]"
                text="Discuss this result with a qualified dentist, oral medicine specialist, or oral pathologist."
              />

              <Recommendation
                color="bg-[#247AA3]"
                text="Keep a record of the lesion and monitor any changes in size, colour, texture, bleeding, or pain."
              />

              <Recommendation
                color="bg-[#20B486]"
                text="Avoid tobacco, smoking, alcohol, and other known oral health risk factors."
              />

              <Recommendation
                color="bg-[#777F87]"
                text="Do not use this screening result as a substitute for a professional examination or biopsy."
              />

            </section>

          </div>


          {/* ================= RIGHT ================= */}

          <aside className="space-y-4">


            {/* Patient info */}

            <section className="bg-white rounded-xl border border-[#DDE4EA] p-5 shadow-sm">

              <h2 className="text-[12px] font-bold tracking-wide text-gray-400 uppercase mb-4">
                MY INFORMATION
              </h2>

              <InfoRow
                label="Patient ID"
                value={patientId}
              />

              <InfoRow
                label="Age"
                value={`${age} yrs`}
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

            </section>


            {/* Screening info */}

            <section className="bg-white rounded-xl border border-[#DDE4EA] p-5 shadow-sm">

              <h2 className="text-[12px] font-bold tracking-wide text-gray-400 uppercase mb-4">
                SCREENING INFO
              </h2>

              <InfoRow
                label="Analysis"
                value="Image Based"
              />

              <InfoRow
                label="Explainability"
                value="Grad-CAM"
              />

              <InfoRow
                label="Status"
                value="Completed"
              />

            </section>


            {/* New screening */}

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


/* INFO ROW */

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


/* RECOMMENDATION */

function Recommendation({ color, text }) {

  return (
    <div className="flex gap-3 items-start py-3 border-b last:border-b-0 border-gray-100">

      <span
        className={`w-[7px] h-[7px] rounded-full ${color} mt-[6px] flex-shrink-0`}
      />

      <p className="text-[13px] text-gray-500 leading-5">
        {text}
      </p>

    </div>
  );
}