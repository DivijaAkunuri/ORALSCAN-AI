import Navbar from "../../components/navbar/Navbar";
import PatientStats from "../../components/patient/PatientStats";
import MyReports from "../../components/patient/MyReports";
import { useNavigate } from "react-router-dom";

export default function PatientDashboard() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      <Navbar />

      <div className="p-8">

        {/* Welcome */}
        <h1 className="text-4xl font-bold text-primary">
          Welcome Back 👋
        </h1>

        <p className="text-gray-500 mt-2">
          View your oral health screening history
        </p>


        {/* Stats */}
        <PatientStats />


        {/* Reports */}
        <div className="mt-8">
          <MyReports />
        </div>


        {/* New Screening */}
        <div className="mt-8">

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

              {/* Left side */}
              <div>

                <h2 className="text-xl font-semibold text-[#163B53]">
                  New Oral Health Screening
                </h2>

                <p className="text-gray-500 mt-2 text-sm">
                  Upload a clear picture of the affected area to begin a
                  preliminary oral health screening.
                </p>

              </div>


              {/* Button */}
              <button
                type="button"
                onClick={() => navigate("/patient/new-screening")}
                className="bg-[#0D4D70] hover:bg-[#093D59] text-white px-7 py-3 rounded-xl font-medium transition whitespace-nowrap"
              >
                Start New Screening
              </button>

            </div>


            {/* Information */}
            <div className="mt-5 bg-[#F4F8FB] rounded-xl p-4">

              <p className="text-sm text-gray-500">
                <span className="font-semibold text-[#163B53]">
                  Before uploading:
                </span>{" "}
                Make sure the image is clear, well-lit, and shows the complete
                affected area.
              </p>

            </div>

          </div>

        </div>

      </div>
    </div>
  );
}