
import Navbar from "../../components/navbar/Navbar";
import PatientStats from "../../components/patient/PatientStats";
import MyReports from "../../components/patient/MyReports";
import { useNavigate } from "react-router-dom";
import { Camera, UploadCloud } from "lucide-react";

export default function PatientDashboard() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      <Navbar />

      <main className="p-6 md:p-8">

        {/* Welcome */}
        <h1 className="text-3xl md:text-4xl font-bold text-[#163B53]">
          Welcome Back 👋
        </h1>

        <p className="text-gray-500 mt-2">
          Here's your oral health screening overview
        </p>

        {/* Statistics */}
        <PatientStats />

        {/* Recent Screenings and New Screening */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-8">

          {/* Recent Screenings */}
          <section className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">

            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold text-[#163B53]">
                Recent Screenings
              </h2>

              <span className="text-sm text-gray-400">
                My History
              </span>
            </div>

            <MyReports />

          </section>

          {/* New Screening */}
          <section className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">

            <h2 className="text-xl font-bold text-[#163B53] mb-6">
              New Screening
            </h2>

            <button
              type="button"
              onClick={() => navigate("/patient/new-screening")}
              className="w-full min-h-[340px] rounded-2xl border-2 border-dashed border-[#9BC5E8] bg-[#EFF7FF] hover:bg-[#E5F2FD] transition flex flex-col items-center justify-center text-center p-6"
            >

              <Camera
                size={46}
                strokeWidth={1.8}
                className="text-[#163B53] mb-5"
              />

              <span className="text-lg font-semibold text-[#163B53]">
                Upload Lesion Image
              </span>

              <span className="text-sm text-gray-500 mt-2">
                JPG, PNG up to 10 MB
              </span>

              <span className="mt-8 flex items-center gap-2 bg-[#0D4D70] hover:bg-[#093D59] text-white px-6 py-3 rounded-xl font-medium">
                <UploadCloud size={18} />
                Start New Screening
              </span>

            </button>

            <p className="text-xs text-gray-500 mt-4 leading-5">
              Please upload a clear, well-lit image showing the affected
              area. This AI screening is experimental and does not replace
              professional medical diagnosis.
            </p>

          </section>

        </div>

      </main>
    </div>
  );
}
