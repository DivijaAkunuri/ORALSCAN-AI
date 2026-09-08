import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Image as ImageIcon,
  Lightbulb,
  Ruler,
  Search,
  Ban,
  Microscope,
} from "lucide-react";

export default function PatientNewScreening() {
  const navigate = useNavigate();

  const [file, setFile] = useState(null);

  const [patientId, setPatientId] = useState("PAT-2342");
  const [age, setAge] = useState("45");
  const [gender, setGender] = useState("Male");
  const [lesionSite, setLesionSite] = useState("Tongue");

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    if (!selectedFile) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/dicom",
    ];

    if (!allowedTypes.includes(selectedFile.type)) {
      alert("Please upload a JPG, PNG, or DICOM image.");
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      alert("File size must be less than 10 MB.");
      return;
    }

    setFile(selectedFile);
  };

  const handleAnalyze = (event) => {
    event.preventDefault();

    if (!file) {
      alert("Please upload a picture of the lesion first.");
      return;
    }

    if (!patientId.trim()) {
      alert("Please enter your Patient ID.");
      return;
    }

    if (!age) {
      alert("Please enter your age.");
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    navigate("/patient/screening-result", {
      state: {
        patientId,
        age,
        gender,
        lesionSite,
        fileName: file.name,
        imageUrl,
      },
    });
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#163B53]">

      {/* Header */}
      <header className="h-[52px] bg-white border-b border-gray-200 flex items-center px-7">

        <button
          type="button"
          onClick={() => navigate("/patient")}
          className="flex items-center gap-1 text-[#3C7295] hover:text-[#174C6D] transition mr-4"
        >
          <ArrowLeft size={17} />

          <span className="text-sm font-medium">
            Back
          </span>
        </button>

        <h1 className="text-[17px] font-semibold">
          New Screening
        </h1>

      </header>


      {/* Main */}
      <main className="p-7">

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_270px] gap-5">

          {/* LEFT */}
          <form
            onSubmit={handleAnalyze}
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-7"
          >

            <h2 className="text-[15px] font-semibold text-gray-700 mb-5">
              Upload Your Oral Lesion Image
            </h2>


            {/* Upload */}
            <label
              htmlFor="patient-lesion-image"
              className="h-[210px] border-2 border-dashed border-[#CBD7DE] rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-[#F8FBFD] transition"
            >

              {file ? (
                <>
                  <ImageIcon
                    size={42}
                    className="text-[#0D4D70] mb-3"
                  />

                  <p className="text-[15px] font-medium text-[#174C6D]">
                    {file.name}
                  </p>

                  <p className="text-sm text-gray-400 mt-2">
                    Click to choose a different image
                  </p>
                </>
              ) : (
                <>
                  <div className="mb-4 text-[#E58C55]">
                    <ImageIcon
                      size={43}
                      strokeWidth={1.8}
                    />
                  </div>

                  <p className="text-[16px] font-medium text-[#174C6D]">
                    Drop image here or click to browse
                  </p>

                  <p className="text-[13px] text-gray-400 mt-2">
                    Supports JPG, PNG, DICOM formats
                  </p>
                </>
              )}

              <input
                id="patient-lesion-image"
                type="file"
                accept=".jpg,.jpeg,.png,.dcm,image/jpeg,image/png"
                onChange={handleFileChange}
                className="hidden"
              />

            </label>


            {/* Patient information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-4 mt-5">

              {/* Patient ID */}
              <div>

                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  PATIENT ID
                </label>

                <input
                  type="text"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 outline-none focus:border-[#0D4D70]"
                  placeholder="PAT-2342"
                />

              </div>


              {/* Age */}
              <div>

                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  AGE
                </label>

                <input
                  type="number"
                  min="1"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 outline-none focus:border-[#0D4D70]"
                  placeholder="45"
                />

              </div>


              {/* Gender */}
              <div>

                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  GENDER
                </label>

                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 bg-white outline-none focus:border-[#0D4D70]"
                >
                  <option value="Male">
                    Male
                  </option>

                  <option value="Female">
                    Female
                  </option>

                  <option value="Other">
                    Other
                  </option>
                </select>

              </div>


              {/* Lesion site */}
              <div>

                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  LESION SITE
                </label>

                <select
                  value={lesionSite}
                  onChange={(e) => setLesionSite(e.target.value)}
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 bg-white outline-none focus:border-[#0D4D70]"
                >

                  <option value="Tongue">
                    Tongue
                  </option>

                  <option value="Gums">
                    Gums
                  </option>

                  <option value="Buccal Mucosa">
                    Buccal Mucosa
                  </option>

                  <option value="Lips">
                    Lips
                  </option>

                  <option value="Palate">
                    Palate
                  </option>

                  <option value="Floor of Mouth">
                    Floor of Mouth
                  </option>

                  <option value="Other">
                    Other
                  </option>

                </select>

              </div>

            </div>


            {/* Analyze */}
            <button
              type="submit"
              className="w-full h-[48px] mt-5 bg-[#0D4D70] hover:bg-[#093D59] text-white rounded-lg flex items-center justify-center gap-2 font-medium text-sm transition"
            >
              <Microscope size={17} />

              Check Image
            </button>

          </form>


          {/* RIGHT TIPS */}
          <aside className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">

            <h2 className="text-[12px] font-bold tracking-wide text-gray-600 mb-4">
              PHOTO TIPS
            </h2>


            {/* Tip 1 */}
            <div className="flex gap-3 mb-4">

              <div className="text-yellow-500 mt-0.5">
                <Lightbulb size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Take the picture in good natural or clinical lighting.
              </p>

            </div>


            {/* Tip 2 */}
            <div className="flex gap-3 mb-4">

              <div className="text-gray-400 mt-0.5">
                <Ruler size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Capture the complete affected area and some surrounding
                healthy tissue.
              </p>

            </div>


            {/* Tip 3 */}
            <div className="flex gap-3 mb-4">

              <div className="text-[#0D8BA8] mt-0.5">
                <Search size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Keep the camera focused and avoid blurry pictures.
              </p>

            </div>


            {/* Tip 4 */}
            <div className="flex gap-3 mb-5">

              <div className="text-red-400 mt-0.5">
                <Ban size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Avoid reflections from saliva, flash, or strong overhead
                lighting.
              </p>

            </div>


            {/* Disclaimer */}
            <div className="bg-[#FFF2C9] rounded-lg p-3">

              <p className="text-[12px] leading-[18px] text-[#956C25]">

                <span className="font-bold">
                  Important:
                </span>{" "}

                This screening is for preliminary support only and does not
                replace a professional medical diagnosis.

              </p>

            </div>

          </aside>

        </div>


        {/* Bottom dots */}
        <div className="flex justify-center items-center gap-2 mt-5">

          <span className="w-2 h-2 rounded-full bg-gray-300" />

          <span className="w-2 h-2 rounded-full bg-[#0D4D70]" />

          <span className="w-2 h-2 rounded-full bg-gray-300" />

        </div>

      </main>

    </div>
  );
}