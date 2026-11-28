
import { useEffect, useState } from "react";
import { Search, Filter, Download, ChevronLeft, ChevronRight } from "lucide-react";

const API_BASE_URL = "http://127.0.0.1:8000";
const PAGE_SIZE = 20;

export default function TransactionHistory() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);

  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadTransactions() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          page_size: String(PAGE_SIZE),
          search: search.trim(),
        });

        if (filter !== "All") {
          params.set("status", filter);
        }

        const response = await fetch(
          `${API_BASE_URL}/api/transactions?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Unable to load transaction records.");
        }

        const data = await response.json();

        setTransactions(data.transactions || []);
        setTotal(data.total || 0);
        setTotalPages(data.total_pages || 0);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTransactions();

    return () => controller.abort();
  }, [page, search, filter]);

  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
  }

  function handleFilterChange(value) {
    setFilter(value);
    setPage(1);
  }

  function exportCsv() {
    if (transactions.length === 0) return;

    const headers = [
      "Transaction ID",
      "Merchant",
      "Category",
      "Amount",
      "Date",
      "Status",
    ];

    const rows = transactions.map((transaction) => [
      transaction.trans_num,
      transaction.merchant,
      transaction.category,
      transaction.amt,
      transaction.trans_date_trans_time,
      Number(transaction.is_fraud) === 1 ? "Fraud" : "Legitimate",
    ]);

    const escapeCsv = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `riskpulse-transactions-page-${page}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }

  const fraudCount = transactions.filter(
    (transaction) => Number(transaction.is_fraud) === 1
  ).length;

  const legitimateCount = transactions.length - fraudCount;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Transaction History
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Search, filter, and review transaction records stored in PostgreSQL.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Transactions</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {total.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Fraudulent on This Page</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {loading ? "—" : fraudCount.toLocaleString()}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Legitimate on This Page</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {loading ? "—" : legitimateCount.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 md:flex-row md:items-center">
          <div>
            <h3 className="font-semibold text-slate-900">
              Transaction Records
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Live records retrieved from PostgreSQL
            </p>
          </div>

          <button
            onClick={exportCsv}
            disabled={transactions.length === 0 || loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Export Current Page
          </button>
        </div>

        <div className="flex flex-col gap-3 p-5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={17}
            />
            <input
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search transaction, merchant, or category..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-blue-500"
            />
          </div>

          <div className="relative">
            <Filter
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <select
              value={filter}
              onChange={(e) => handleFilterChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm outline-none focus:border-blue-500 sm:w-44"
            >
              <option value="All">All Transactions</option>
              <option value="Fraud">Fraud</option>
              <option value="Legitimate">Legitimate</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mx-5 mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-4">Transaction ID</th>
                <th className="px-5 py-4">Merchant</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Amount</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Loading transaction records...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    Transaction records could not be loaded.
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((transaction) => {
                  const isFraud = Number(transaction.is_fraud) === 1;

                  return (
                    <tr
                      key={transaction.trans_num}
                      className="border-t border-slate-100 text-sm transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-medium text-slate-700">
                        {transaction.trans_num}
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {transaction.merchant}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {transaction.category}
                      </td>

                      <td className="px-5 py-4 font-medium text-slate-800">
                        ${Number(transaction.amt).toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {transaction.trans_date_trans_time}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isFraud
                              ? "bg-red-50 text-red-700"
                              : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {isFraud ? "Fraud" : "Legitimate"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing {transactions.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0}
            {" "}to{" "}
            {Math.min(page * PAGE_SIZE, total).toLocaleString()}
            {" "}of {total.toLocaleString()} transactions
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span className="px-2 text-sm text-slate-600">
              Page {page} of {totalPages.toLocaleString()}
            </span>

            <button
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages || loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
