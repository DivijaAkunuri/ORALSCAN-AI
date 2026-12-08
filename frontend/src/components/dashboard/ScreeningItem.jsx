
import { Eye, Download, Trash2 } from "lucide-react";

export default function ScreeningItem({
  item,
  onView,
  onDownload,
  onDelete,
  busy = false,
}) {
  const badgeColor = {
    Normal: "bg-green-100 text-green-700",
    "Pre-cancerous": "bg-yellow-100 text-yellow-700",
    "Suspicious Lesion": "bg-amber-100 text-amber-700",
    Cancerous: "bg-red-100 text-red-700",
    "Oral Cancer": "bg-red-100 text-red-700",
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 py-4 border-b">

      <div className="min-w-0">
        <h3 className="font-semibold text-gray-800">
          {item.patientName || "Unknown Patient"}
        </h3>

        <p className="text-sm text-gray-500">
          Patient ID: {item.patientId || "Unavailable"}
        </p>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-4">

        <div className="text-right">
          <p className="text-sm text-gray-500">
            {formatDate(item.createdAt)}
          </p>

          <span
            className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${
              badgeColor[item.prediction] ||
              "bg-gray-100 text-gray-600"
            }`}
          >
            {item.prediction || "Pending"}
          </span>
        </div>

        <div className="flex items-center gap-3">

          <button
            type="button"
            onClick={() => onView(item)}
            disabled={busy}
            title="View screening"
            className="text-[#0D4D70] hover:text-blue-700 disabled:opacity-40"
          >
            <Eye size={19} />
          </button>

          <button
            type="button"
            onClick={() => onDownload(item)}
            disabled={busy}
            title="Download PDF"
            className="text-[#0D4D70] hover:text-blue-700 disabled:opacity-40"
          >
            <Download size={19} />
          </button>

          <button
            type="button"
            onClick={() => onDelete(item)}
            disabled={busy}
            title="Delete screening"
            className="text-red-500 hover:text-red-700 disabled:opacity-40"
          >
            <Trash2 size={19} />
          </button>

        </div>
      </div>
    </div>
  );
}
