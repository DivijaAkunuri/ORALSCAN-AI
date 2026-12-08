
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Microscope,
  Image as ImageIcon,
  Lightbulb,
  Ruler,
  Search,
  Ban,
} from "lucide-react";

export default function NewScreening() {
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [patientId, setPatientId] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("Male");
  const [lesionSite, setLesionSite] = useState("Tongue");
  const [loading, setLoading] = useState(false);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/dicom",
      "application/dicom",
    ];

    const isDicom =
      selectedFile.name.toLowerCase().endsWith(".dcm") ||
      selectedFile.name.toLowerCase().endsWith(".dicom");

    if (!allowedTypes.includes(selectedFile.type) && !isDicom) {
      alert("Please upload a JPG, PNG, or DICOM image.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      alert("File size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
  };

  const handleAnalyze = async (event) => {
    event.preventDefault();

    if (!patientId.trim()) {
      alert("Please enter the patient's Patient ID.");
      return;
    }

    if (!file) {
      alert("Please upload a lesion image first.");
      return;
    }

    if (!age || Number(age) < 1 || Number(age) > 120) {
      alert("Please enter a valid patient age.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Your login session has expired. Please sign in again.");
      navigate("/login");
      return;
    }

    const formData = new FormData();

    formData.append("image", file);
    formData.append("patientId", patientId.trim().toUpperCase());
    formData.append("age", age);
    formData.append("gender", gender);
    formData.append("lesionSite", lesionSite);

    try {
      setLoading(true);

      const response = await fetch(
        "http://127.0.0.1:5000/api/upload/image",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      // Handle rejected images before checking response.ok,
      // because the backend returns HTTP 422 for invalid images.
      if (data.status === "rejected") {
        const imagePreview = URL.createObjectURL(file);

        navigate("/doctor/screening-result", {
          state: {
            ...data,
            success: false,
            status: "rejected",
            prediction: "INVALID",
            imagePreview,
            patientId: patientId.trim().toUpperCase(),
            patientName: data.patient?.patientName || "",
            age: data.patient?.age ?? age,
            gender: data.patient?.gender || gender,
            lesionSite: data.patient?.lesionSite || lesionSite,
            scanDate: new Date().toISOString(),
          },
        });

        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to complete the screening."
        );
      }

      // Successful screening navigation remains unchanged.
      navigate("/doctor/screening-result", {
        state: {
          ...data,
          patientId:
            data.patient?.patientId || patientId.trim().toUpperCase(),
          patientName: data.patient?.patientName || "",
          age: data.patient?.age ?? age,
          gender: data.patient?.gender || gender,
          lesionSite: data.patient?.lesionSite || lesionSite,
        },
      });
    } catch (error) {
      console.error("DOCTOR SCREENING ERROR:", error);
      alert(error.message || "Screening failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#163B53]">
      <header className="h-[52px] bg-white border-b border-gray-200 flex items-center px-7">
        <button
          type="button"
          onClick={() => navigate("/doctor")}
          className="flex items-center gap-1 text-[#3C7295] hover:text-[#174C6D] transition mr-4"
        >
          <ArrowLeft size={17} />
          <span className="text-sm font-medium">Back</span>
        </button>

        <h1 className="text-[17px] font-semibold text-[#163B53]">
          New Screening
        </h1>
      </header>

      <main className="p-7">
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_270px] gap-5">
          <form
            onSubmit={handleAnalyze}
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-7"
          >
            <h2 className="text-[15px] font-semibold text-gray-700 mb-5">
              Upload Lesion Image
            </h2>

            <label
              htmlFor="lesion-image"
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
                    <ImageIcon size={43} strokeWidth={1.8} />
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
                id="lesion-image"
                type="file"
                accept=".jpg,.jpeg,.png,.dcm,.dicom,image/jpeg,image/png,application/dicom"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-4 mt-5">
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  PATIENT ID *
                </label>

                <input
                  type="text"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 outline-none focus:border-[#0D4D70] focus:ring-1 focus:ring-[#0D4D70]"
                  placeholder="Enter patient's OS-XXXXXXXXXXXX ID"
                />

                <p className="text-[11px] text-gray-400 mt-1">
                  Enter the Patient ID registered in ORALSCAN-AI.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  AGE *
                </label>

                <input
                  type="number"
                  min="1"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  required
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 outline-none focus:border-[#0D4D70] focus:ring-1 focus:ring-[#0D4D70]"
                  placeholder="Patient age"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  GENDER
                </label>

                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 bg-white outline-none focus:border-[#0D4D70]"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">
                    Prefer not to say
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  LESION SITE
                </label>

                <select
                  value={lesionSite}
                  onChange={(e) => setLesionSite(e.target.value)}
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 bg-white outline-none focus:border-[#0D4D70]"
                >
                  <option value="Tongue">Tongue</option>
                  <option value="Gums">Gums</option>
                  <option value="Buccal Mucosa">Buccal Mucosa</option>
                  <option value="Lips">Lips</option>
                  <option value="Palate">Palate</option>
                  <option value="Floor of Mouth">Floor of Mouth</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[48px] mt-5 bg-[#0D4D70] hover:bg-[#093D59] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-lg flex items-center justify-center gap-2 font-medium text-sm transition"
            >
              <Microscope size={17} />
              {loading ? "Analyzing Image..." : "Analyze Image"}
            </button>
          </form>

          <aside className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-[12px] font-bold tracking-wide text-gray-600 mb-4">
              CAPTURE TIPS
            </h2>

            <div className="flex gap-3 mb-4">
              <div className="text-yellow-500 mt-0.5">
                <Lightbulb size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Use good natural or clinical lighting to avoid shadows on the
                lesion area.
              </p>
            </div>

            <div className="flex gap-3 mb-4">
              <div className="text-gray-400 mt-0.5">
                <Ruler size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Capture the full lesion with at least 1cm of surrounding
                healthy tissue.
              </p>
            </div>

            <div className="flex gap-3 mb-4">
              <div className="text-[#0D8BA8] mt-0.5">
                <Search size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Ensure the image is in focus and has a minimum resolution of
                224×224px.
              </p>
            </div>

            <div className="flex gap-3 mb-5">
              <div className="text-red-400 mt-0.5">
                <Ban size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Avoid motion blur and reflections from saliva or lighting.
              </p>
            </div>

            <div className="bg-[#FFF2C9] rounded-lg p-3">
              <p className="text-[12px] leading-[18px] text-[#956C25]">
                <span className="font-bold">Disclaimer:</span> This tool
                provides preliminary screening support only. It does not
                establish a diagnosis. Clinical assessment by a qualified
                professional is required.
              </p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
