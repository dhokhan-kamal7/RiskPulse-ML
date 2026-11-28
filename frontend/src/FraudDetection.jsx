
import { useState } from "react";
import { uploadTransactionsCsv } from "./api";
import {
  Upload,
  FileSpreadsheet,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function FraudDetection() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0];

    setError("");
    setResult(null);
    setCurrentPage(1);

    if (!selected) return;

    if (!selected.name.toLowerCase().endsWith(".csv")) {
      setFile(null);
      setError("Please select a CSV file.");
      return;
    }

    setFile(selected);
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a CSV file first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setCurrentPage(1);

    try {
      const data = await uploadTransactionsCsv(file);
      setResult(data);
    } catch (err) {
      setError(err.message || "Prediction failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const formatProbability = (value) =>
    `${(Number(value) * 100).toFixed(2)}%`;

  // Calculate pagination dynamically
  const allResults = result?.results || [];
  const totalResults = allResults.length;
  const totalPages = Math.ceil(totalResults / pageSize);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalResults);

  const currentResults = allResults.slice(startIndex, endIndex);

  const handlePageSizeChange = (event) => {
    setPageSize(Number(event.target.value));
    setCurrentPage(1);
  };

  const goToPreviousPage = () => {
    setCurrentPage((page) => Math.max(1, page - 1));
  };

  const goToNextPage = () => {
    setCurrentPage((page) => Math.min(totalPages, page + 1));
  };

  return (
    <div className="space-y-7">
      <div>
        <p className="text-sm font-medium text-blue-600">
          Machine learning analysis
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
          Fraud Detection
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Upload transaction data and analyze it using the trained CatBoost model.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Upload size={21} />
          </div>
          <div>
            <h2 className="font-bold text-slate-900">Batch CSV analysis</h2>
            <p className="text-sm text-slate-500">
              Select a transaction dataset to begin prediction.
            </p>
          </div>
        </div>

        <label className="mt-7 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center transition hover:border-blue-400 hover:bg-blue-50/40">
          <FileSpreadsheet size={36} className="text-blue-500" />
          <span className="mt-4 font-semibold text-slate-800">
            Choose a CSV file
          </span>
          <span className="mt-1 text-sm text-slate-500">
            CSV format only
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleFileChange}
            disabled={loading}
          />
        </label>

        {file && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex min-w-0 items-center gap-3">
              <FileSpreadsheet className="shrink-0 text-emerald-600" size={22} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {file.name}
                </p>
                <p className="text-xs text-slate-500">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setFile(null);
                setResult(null);
                setError("");
                setCurrentPage(1);
              }}
              disabled={loading}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Remove file"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={!file || loading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Analyzing transactions...
            </>
          ) : (
            <>
              <ShieldCheck size={18} />
              Analyze transactions
            </>
          )}
        </button>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          The uploaded CSV must contain the original transaction columns
          expected by the trained model. Use a compatible raw transaction
          dataset, not the preprocessed CSV.
        </p>
      </section>

      {result && (
        <>
          <section className="grid gap-5 sm:grid-cols-3">
            <ResultCard
              title="Transactions analyzed"
              value={result.total_transactions}
              icon={FileSpreadsheet}
              color="blue"
            />
            <ResultCard
              title="Fraud detected"
              value={result.fraud_detected}
              icon={ShieldAlert}
              color="red"
            />
            <ResultCard
              title="Legitimate transactions"
              value={result.total_transactions - result.fraud_detected}
              icon={ShieldCheck}
              color="green"
            />
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold text-slate-900">
                  Prediction results
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  CatBoost model output for the uploaded dataset
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="prediction-page-size"
                  className="text-sm text-slate-500"
                >
                  Rows per page
                </label>
                <select
                  id="prediction-page-size"
                  value={pageSize}
                  onChange={handlePageSizeChange}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
                >
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={250}>250</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Transaction</th>
                    <th className="px-6 py-4">Merchant</th>
                    <th className="px-6 py-4 text-right">Amount</th>
                    <th className="px-6 py-4 text-center">Prediction</th>
                    <th className="px-6 py-4 text-right">Fraud probability</th>
                    <th className="px-6 py-4 text-center">Risk level</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {currentResults.map((row, index) => (
                    <tr
                      key={row.trans_num || startIndex + index}
                      className="hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-slate-600">
                        {row.trans_num || `Transaction ${startIndex + index + 1}`}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-sm font-medium text-slate-800">
                        {row.merchant || "—"}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm text-slate-700">
                        {row.amt != null ? Number(row.amt).toFixed(2) : "—"}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            Number(row.prediction) === 1
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {Number(row.prediction) === 1 ? "Fraud" : "Legitimate"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-semibold text-slate-700">
                        {formatProbability(row.fraud_probability)}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            row.risk_level === "High"
                              ? "bg-red-100 text-red-700"
                              : row.risk_level === "Medium"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {row.risk_level}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-4 border-t border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-800">
                  {totalResults === 0 ? 0 : (startIndex + 1).toLocaleString()}
                </span>
                {"–"}
                <span className="font-semibold text-slate-800">
                  {endIndex.toLocaleString()}
                </span>
                {" of "}
                <span className="font-semibold text-slate-800">
                  {totalResults.toLocaleString()}
                </span>
                {" predictions"}
              </p>

              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-500">
                  Page {currentPage.toLocaleString()} of {totalPages.toLocaleString()}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={goToPreviousPage}
                    disabled={currentPage === 1}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <button
                    onClick={goToNextPage}
                    disabled={currentPage >= totalPages}
                    className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function ResultCard({ title, value, icon: Icon, color }) {
  const styles = {
    blue: "bg-blue-50 text-blue-600",
    red: "bg-red-50 text-red-600",
    green: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${styles[color]}`}>
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">
        {Number(value).toLocaleString()}
      </p>
    </div>
  );
}
