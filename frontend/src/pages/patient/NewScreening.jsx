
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

const API_URL = "http://localhost:5000/api/upload/image";

export default function PatientNewScreening() {
  const navigate = useNavigate();

  // Logged-in patient information
  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch (error) {
    console.error("Unable to read user information:", error);
  }

  const token = user?.token || localStorage.getItem("token");
  const patientId = user?.patientId || "";

  const [file, setFile] = useState(null);

  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [lesionSite, setLesionSite] = useState("Tongue");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState("");

  // IMAGE SELECTION
  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];

    if (!selectedFile) return;

    const allowedTypes = ["image/jpeg", "image/png"];

    if (!allowedTypes.includes(selectedFile.type)) {
      setUploadError("Please upload a JPG or PNG image.");
      setFile(null);
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setUploadError("File size must be less than 10 MB.");
      setFile(null);
      event.target.value = "";
      return;
    }

    setUploadError("");
    setFile(selectedFile);
  };

  // IMAGE UPLOAD AND AI ANALYSIS
  const handleAnalyze = async (event) => {
    event.preventDefault();

    if (!file) {
      setUploadError("Please upload an oral image first.");
      return;
    }

    if (!user || user.role !== "Patient" || !token) {
      setUploadError(
        "Your login session is missing. Please sign in again."
      );
      return;
    }

    if (!patientId) {
      setUploadError(
        "Patient ID is missing. Please sign in again."
      );
      return;
    }

    if (!age || Number(age) < 1 || Number(age) > 120) {
      setUploadError(
        "Please enter a valid age between 1 and 120."
      );
      return;
    }

    setUploadError("");
    setIsSubmitting(true);

    const imagePreview = URL.createObjectURL(file);

    try {
      const formData = new FormData();

      formData.append("image", file);
      formData.append("age", age);
      formData.append("gender", gender);
      formData.append("lesionSite", lesionSite);

      // Send authenticated request to backend
      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      console.log("COMPLETE AI RESPONSE:", result);

      // INVALID IMAGE
      if (result.status === "rejected") {
        navigate("/patient/screening-result", {
          state: {
            status: "rejected",
            prediction: result.prediction || "INVALID",
            confidence: result.confidence,
            message: result.message,

            patientId,
            patientName: user.name,
            age,
            gender,
            lesionSite,

            fileName: file.name,
            imagePreview,
          },
        });

        return;
      }

      // VALID ORAL IMAGE + LESION RESULT
      if (response.ok && result.status === "accepted") {
        const lesionAnalysis = result.lesionAnalysis || null;

        if (
          !lesionAnalysis ||
          !lesionAnalysis.probabilities ||
          !["Normal", "Pre-cancerous", "Cancerous"].every(
            (category) =>
              Number.isFinite(
                Number(lesionAnalysis.probabilities[category])
              )
          )
        ) {
          throw new Error(
            "Image was accepted, but the three-category lesion results were not received. Check the backend response."
          );
        }

        navigate("/patient/screening-result", {
          state: {
            status: "accepted",

            // Three-category lesion result
            prediction: lesionAnalysis.prediction,
            confidence: lesionAnalysis.confidence,
            probabilities: lesionAnalysis.probabilities,
            lesionAnalysis,

            // Image Gate result
            imageGate: result.imageGate || null,

            message:
              lesionAnalysis.message || result.message,

            // Patient information
            patientId,
            patientName: user.name,
            age,
            gender,
            lesionSite,

            // Uploaded image
            fileName: file.name,
            imagePreview,
            imageUrl: imagePreview,
            backendImageUrl: result.imageUrl,

            // Saved screening information
            scanId: result.scanId,
            createdAt: result.createdAt,
          },
        });

        return;
      }

      throw new Error(
        result.message ||
          "Unable to process the uploaded image."
      );

    } catch (error) {
      URL.revokeObjectURL(imagePreview);

      console.error("IMAGE UPLOAD ERROR:", error);

      setUploadError(
        error.message ||
          "Unable to connect to the screening server. Please try again."
      );

    } finally {
      setIsSubmitting(false);
    }
  };

  // USER INTERFACE
  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#163B53]">

      {/* HEADER */}
      <header className="h-[52px] bg-white border-b border-gray-200 flex items-center px-7">

        <button
          type="button"
          onClick={() => navigate("/patient")}
          className="flex items-center gap-1 text-[#3C7295] hover:text-[#174C6D] transition mr-4"
        >
          <ArrowLeft size={17} />
          <span className="text-sm font-medium">Back</span>
        </button>

        <h1 className="text-[17px] font-semibold">
          New Screening
        </h1>

      </header>

      {/* MAIN */}
      <main className="p-7">

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_270px] gap-5">

          {/* LEFT SECTION */}
          <form
            onSubmit={handleAnalyze}
            className="bg-white rounded-xl border border-gray-200 shadow-sm p-7"
          >

            <h2 className="text-[15px] font-semibold text-gray-700 mb-5">
              Upload Your Oral Lesion Image
            </h2>

            {/* IMAGE UPLOAD */}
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
                    Supports JPG and PNG formats
                  </p>
                </>
              )}

              <input
                id="patient-lesion-image"
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                onChange={handleFileChange}
                className="hidden"
                disabled={isSubmitting}
              />

            </label>

            {/* PATIENT INFORMATION */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-4 mt-5">

              {/* PATIENT ID */}
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  PATIENT ID
                </label>

                <input
                  type="text"
                  value={patientId}
                  readOnly
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 bg-gray-50 outline-none"
                />
              </div>

              {/* AGE */}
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
                  placeholder="Enter age"
                  disabled={isSubmitting}
                />
              </div>

              {/* GENDER */}
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  GENDER
                </label>

                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 bg-white outline-none focus:border-[#0D4D70]"
                  disabled={isSubmitting}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* LESION SITE */}
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-1">
                  LESION SITE
                </label>

                <select
                  value={lesionSite}
                  onChange={(e) => setLesionSite(e.target.value)}
                  className="w-full h-[40px] border border-gray-300 rounded-lg px-3 text-sm text-gray-700 bg-white outline-none focus:border-[#0D4D70]"
                  disabled={isSubmitting}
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

            {/* ERROR MESSAGE */}
            {uploadError && (
              <div
                role="alert"
                className="mt-4 bg-red-50 border border-red-200 text-red-600 rounded-lg p-3 text-sm"
              >
                {uploadError}
              </div>
            )}

            {/* ANALYZE BUTTON */}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full h-[48px] mt-5 text-white rounded-lg flex items-center justify-center gap-2 font-medium text-sm transition ${
                isSubmitting
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-[#0D4D70] hover:bg-[#093D59]"
              }`}
            >
              <Microscope size={17} />

              {isSubmitting
                ? "Analyzing Image..."
                : "Check Image"}
            </button>

            {isSubmitting && (
              <p className="text-center text-xs text-gray-400 mt-3">
                Please wait while both AI models analyze your image.
              </p>
            )}

          </form>

          {/* RIGHT PHOTO TIPS */}
          <aside className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">

            <h2 className="text-[12px] font-bold tracking-wide text-gray-600 mb-4">
              PHOTO TIPS
            </h2>

            <div className="flex gap-3 mb-4">
              <div className="text-yellow-500 mt-0.5">
                <Lightbulb size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Take the picture in good natural or clinical lighting.
              </p>
            </div>

            <div className="flex gap-3 mb-4">
              <div className="text-gray-400 mt-0.5">
                <Ruler size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Capture the complete affected area and some surrounding
                healthy tissue.
              </p>
            </div>

            <div className="flex gap-3 mb-4">
              <div className="text-[#0D8BA8] mt-0.5">
                <Search size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Keep the camera focused and avoid blurry pictures.
              </p>
            </div>

            <div className="flex gap-3 mb-5">
              <div className="text-red-400 mt-0.5">
                <Ban size={20} />
              </div>

              <p className="text-[13px] leading-[19px] text-gray-500">
                Avoid reflections from saliva, flash, or strong overhead
                lighting.
              </p>
            </div>

            {/* DISCLAIMER */}
            <div className="bg-[#FFF2C9] rounded-lg p-3">
              <p className="text-[12px] leading-[18px] text-[#956C25]">
                <span className="font-bold">Important:</span>{" "}
                This screening is for experimental preliminary support only
                and does not replace a professional medical diagnosis.
              </p>
            </div>

          </aside>

        </div>

        {/* BOTTOM DOTS */}
        <div className="flex justify-center items-center gap-2 mt-5">
          <span className="w-2 h-2 rounded-full bg-gray-300" />
          <span className="w-2 h-2 rounded-full bg-[#0D4D70]" />
          <span className="w-2 h-2 rounded-full bg-gray-300" />
        </div>

      </main>
    </div>
  );
}
