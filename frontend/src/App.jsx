
import { useEffect, useState } from "react";
import {
  checkApiHealth,
  getDashboardOverview,
  getTransactions,
} from "./api";

import FraudDetection from "./FraudDetection";
import ModelComparison from "./ModelComparison";
import Explainability from "./Explainability";
import TransactionHistory from "./TransactionHistory";

import {
  LayoutDashboard,
  ShieldAlert,
  Activity,
  BrainCircuit,
  History,
  Settings,
  Bell,
  Search,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  CreditCard,
  TrendingUp,
  Menu,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const API_BASE_URL = "http://127.0.0.1:8000";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Fraud Detection", icon: ShieldAlert },
  { label: "Model Comparison", icon: BrainCircuit },
  { label: "Explainability", icon: Activity },
  { label: "Transaction History", icon: History },
];

function normalizeMetric(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) return null;

  return number <= 1 ? number * 100 : number;
}

function formatPercent(value) {
  const number = normalizeMetric(value);

  return number === null ? "—" : `${number.toFixed(2)}%`;
}

function getModels(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.models)) return data.models;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

function getF1(model) {
  return normalizeMetric(model.f1 ?? model.f1_score);
}

function getModelName(model) {
  return model.name ?? model.model ?? model.model_name ?? "Unnamed model";
}

function App() {
  const [apiStatus, setApiStatus] = useState("checking");
  const [activePage, setActivePage] = useState("Overview");

  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardError, setDashboardError] = useState("");

  const [recentTransactions, setRecentTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);

  const [modelData, setModelData] = useState([]);
  const [modelSource, setModelSource] = useState("");
  const [modelLoading, setModelLoading] = useState(true);
  const [modelError, setModelError] = useState("");

  // Load dashboard statistics from PostgreSQL.
  useEffect(() => {
    let mounted = true;

    getDashboardOverview()
      .then((data) => {
        if (mounted) {
          setDashboardData(data);
          setDashboardError("");
        }
      })
      .catch((error) => {
        if (mounted) {
          setDashboardError(error.message || "Dashboard data unavailable.");
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Load recent transactions from PostgreSQL.
  useEffect(() => {
    let mounted = true;

    getTransactions()
      .then((data) => {
        if (mounted) {
          setRecentTransactions(data.transactions || []);
        }
      })
      .catch((error) => {
        console.error("Transaction loading error:", error);
      })
      .finally(() => {
        if (mounted) setTransactionsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Load actual model evaluation metrics from the API.
  useEffect(() => {
    let mounted = true;

    async function loadModelMetrics() {
      setModelLoading(true);
      setModelError("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/models/comparison`
        );

        if (!response.ok) {
          throw new Error("Unable to load model performance metrics.");
        }

        const data = await response.json();

        if (mounted) {
          const models = getModels(data);

          if (models.length === 0) {
            throw new Error("No model evaluation data was returned.");
          }

          setModelData(models);
          setModelSource(data.source || "");
        }
      } catch (error) {
        if (mounted) {
          setModelError(error.message || "Model metrics unavailable.");
        }
      } finally {
        if (mounted) setModelLoading(false);
      }
    }

    loadModelMetrics();

    return () => {
      mounted = false;
    };
  }, []);

  // Check API and database connection.
  useEffect(() => {
    let mounted = true;

    const verifyConnection = async () => {
      try {
        await checkApiHealth();
        if (mounted) setApiStatus("online");
      } catch {
        if (mounted) setApiStatus("offline");
      }
    };

    verifyConnection();

    const interval = setInterval(verifyConnection, 30000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  // Determine the best model dynamically using F1-score.
  const bestModel = modelData
    .filter((model) => getF1(model) !== null)
    .reduce((best, current) => {
      if (!best || getF1(current) > getF1(best)) {
        return current;
      }
      return best;
    }, null);

  const bestF1 = bestModel ? getF1(bestModel) : null;

  const chartData = (dashboardData?.monthly_trend || []).map((item) => ({
    month: item.month,
    legitimate: Number(item.transactions) - Number(item.fraud),
    fraud: Number(item.fraud),
  }));

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-800">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[250px] flex-col bg-[#111b2e] text-white lg:flex">
        <div className="flex h-[84px] items-center gap-3 border-b border-white/10 px-7">
          <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white">
            <img
              src="/riskpulse-logo.png"
              alt="RiskPulse"
              className="h-full w-full object-contain p-1"
            />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight">RiskPulse</h1>
            <p className="text-xs uppercase tracking-[2px] text-slate-500">
              Intelligence platform
            </p>
          </div>
        </div>

        <div className="px-5 pt-9">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-[2px] text-slate-500">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map(({ label, icon: Icon }) => (
              <button
                key={label}
                onClick={() => setActivePage(label)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                  activePage === label
                    ? "bg-blue-500 text-white shadow-lg shadow-blue-950/30"
                    : "text-slate-500 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={18} strokeWidth={1.8} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-5">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Activity size={15} className="text-emerald-400" />
              System status
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus === "online"
                    ? "bg-emerald-400"
                    : apiStatus === "offline"
                    ? "bg-red-400"
                    : "bg-amber-400"
                }`}
              />

              {apiStatus === "online"
                ? "API connected"
                : apiStatus === "offline"
                ? "API disconnected"
                : "Checking connection..."}
            </div>
          </div>

          <button className="mt-5 flex items-center gap-3 px-3 text-sm text-slate-500 hover:text-white">
            <Settings size={18} />
            Settings
          </button>
        </div>
      </aside>

      <main className="lg:ml-[250px]">
        <header className="sticky top-0 z-10 flex h-[84px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl md:px-9">
          <div className="flex items-center gap-3">
            <button className="text-slate-500 lg:hidden">
              <Menu />
            </button>

            <div>
              <p className="text-sm text-slate-500">
                Workspace / {activePage}
              </p>

              <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-900">
                {activePage === "Overview"
                  ? "Dashboard Overview"
                  : activePage}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button className="hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 sm:flex">
              <Search size={18} />
            </button>

            <button className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500">
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-red-500" />
            </button>

            <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                RP
              </div>

              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-800">
                  Administrator
                </p>
                <p className="text-sm text-slate-500">System Admin</p>
              </div>

              <ChevronDown
                size={15}
                className="hidden text-slate-500 sm:block"
              />
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1500px] space-y-7 p-5 md:p-9">
          {activePage === "Fraud Detection" ? (
            <FraudDetection />
          ) : activePage === "Model Comparison" ? (
            <ModelComparison />
          ) : activePage === "Explainability" ? (
            <Explainability />
          ) : activePage === "Transaction History" ? (
            <TransactionHistory />
          ) : activePage === "Overview" ? (
            <>
              <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                <div>
                  <p className="text-sm font-medium text-blue-600">
                    Fraud intelligence center
                  </p>

                  <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                    Good afternoon.
                  </h1>

                  <p className="mt-2 text-sm text-slate-500">
                    Monitor transactions and identify suspicious activity
                    across your network.
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm">
                  <Activity size={16} className="text-emerald-500" />
                  Live monitoring
                  <span className="ml-1 h-2 w-2 rounded-full bg-emerald-500" />
                </div>
              </section>

              {dashboardError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {dashboardError}
                </div>
              )}

              <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  title="Total transactions"
                  value={
                    dashboardData
                      ? dashboardData.total_transactions.toLocaleString()
                      : "Loading..."
                  }
                  change="Database"
                  positive
                  icon={CreditCard}
                  color="blue"
                  note="Transactions in dataset"
                />

                <MetricCard
                  title="Fraud detected"
                  value={
                    dashboardData
                      ? dashboardData.fraud_detected.toLocaleString()
                      : "Loading..."
                  }
                  change="Database"
                  positive
                  icon={ShieldAlert}
                  color="red"
                  note="Fraud cases in dataset"
                />

                <MetricCard
                  title="Fraud rate"
                  value={
                    dashboardData
                      ? `${dashboardData.fraud_rate}%`
                      : "Loading..."
                  }
                  change="Database"
                  positive
                  icon={TrendingUp}
                  color="amber"
                  note="Share of fraudulent transactions"
                />

                <MetricCard
                  title="Best model F1-score"
                  value={
                    modelLoading
                      ? "Loading..."
                      : modelError
                      ? "Unavailable"
                      : bestF1 !== null
                      ? formatPercent(bestF1)
                      : "—"
                  }
                  change={bestModel ? getModelName(bestModel) : "Model metrics"}
                  positive
                  icon={BrainCircuit}
                  color="green"
                  note="Highest F1-score"
                />
              </section>

              <section className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Transaction activity
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        Monthly transaction volume and fraud cases from
                        PostgreSQL
                      </p>
                    </div>

                    <span className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600">
                      All available months
                    </span>
                  </div>

                  <div className="mt-7 h-[280px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient
                            id="legitGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#3b82f6"
                              stopOpacity={0.2}
                            />
                            <stop
                              offset="95%"
                              stopColor="#3b82f6"
                              stopOpacity={0}
                            />
                          </linearGradient>

                          <linearGradient
                            id="fraudGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#ef4444"
                              stopOpacity={0.2}
                            />
                            <stop
                              offset="95%"
                              stopColor="#ef4444"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          stroke="#edf0f5"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="month"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: "#94a3b8",
                            fontSize: 12,
                          }}
                          dy={10}
                        />

                        <YAxis
                          yAxisId="left"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: "#64748b",
                            fontSize: 12,
                          }}
                        />

                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: "#64748b",
                            fontSize: 12,
                          }}
                        />

                        <Tooltip />

                        <Area
                          yAxisId="left"
                          type="monotone"
                          dataKey="legitimate"
                          name="Legitimate"
                          stroke="#3b82f6"
                          strokeWidth={2.5}
                          fill="url(#legitGradient)"
                        />

                        <Area
                          yAxisId="right"
                          type="monotone"
                          dataKey="fraud"
                          name="Fraudulent"
                          stroke="#ef4444"
                          strokeWidth={2.5}
                          fill="url(#fraudGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-3 flex gap-6 text-xs text-slate-500">
                    <span>
                      <i className="mr-2 inline-block h-2 w-2 rounded-full bg-blue-500" />
                      Legitimate
                    </span>

                    <span>
                      <i className="mr-2 inline-block h-2 w-2 rounded-full bg-red-500" />
                      Fraudulent
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h3 className="font-bold text-slate-900">
                    Model performance
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {bestModel
                      ? `${getModelName(bestModel)} · Best performing model`
                      : "Model evaluation results"}
                  </p>

                  {modelLoading ? (
                    <p className="py-12 text-center text-sm text-slate-500">
                      Loading model metrics...
                    </p>
                  ) : modelError ? (
                    <p className="py-12 text-center text-sm text-red-600">
                      {modelError}
                    </p>
                  ) : bestModel ? (
                    <>
                      <div className="mt-8 text-center">
                        <p className="text-sm font-medium text-slate-500">
                          F1-score
                        </p>

                        <p className="mt-2 text-5xl font-bold tracking-tight text-blue-600">
                          {formatPercent(bestModel.f1 ?? bestModel.f1_score)}
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          Model evaluation performance
                        </p>
                      </div>

                      <div className="mt-8 space-y-5">
                        {[
                          {
                            label: "Precision",
                            value: bestModel.precision,
                          },
                          {
                            label: "Recall",
                            value: bestModel.recall,
                          },
                          {
                            label: "Accuracy",
                            value: bestModel.accuracy,
                          },
                        ].map((metric) => {
                          const percentage = normalizeMetric(metric.value);

                          return (
                            <div key={metric.label}>
                              <div className="mb-2 flex justify-between text-sm">
                                <span className="font-medium text-slate-600">
                                  {metric.label}
                                </span>

                                <span className="font-semibold text-slate-900">
                                  {formatPercent(metric.value)}
                                </span>
                              </div>

                              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full bg-blue-600"
                                  style={{
                                    width: `${
                                      percentage === null
                                        ? 0
                                        : Math.max(0, Math.min(100, percentage))
                                    }%`,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {modelSource && (
                        <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-400">
                          Source: {modelSource}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="py-12 text-center text-sm text-slate-500">
                      No model evaluation data available.
                    </p>
                  )}
                </div>
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-6">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Latest transaction records from PostgreSQL
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Actual transaction records from the database
                    </p>
                  </div>

                  <button
                    onClick={() => setActivePage("Transaction History")}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                  >
                    View all transactions{" "}
                    <ArrowUpRight size={14} className="ml-1 inline" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-600">
                      <tr>
                        <th className="px-6 py-5 font-semibold">
                          Transaction ID
                        </th>
                        <th className="px-6 py-5 font-semibold">
                          Merchant
                        </th>
                        <th className="px-6 py-5 font-semibold">
                          Category
                        </th>
                        <th className="px-6 py-5 text-right font-semibold">
                          Amount
                        </th>
                        <th className="px-6 py-5 text-center font-semibold">
                          Status
                        </th>
                        <th className="px-6 py-5 font-semibold">Time</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {transactionsLoading ? (
                        <tr>
                          <td
                            colSpan="6"
                            className="px-6 py-8 text-center text-slate-500"
                          >
                            Loading transactions...
                          </td>
                        </tr>
                      ) : recentTransactions.length === 0 ? (
                        <tr>
                          <td
                            colSpan="6"
                            className="px-6 py-8 text-center text-slate-500"
                          >
                            No transactions found.
                          </td>
                        </tr>
                      ) : (
                        recentTransactions.map((transaction) => (
                          <tr
                            key={transaction.trans_num}
                            className="transition-colors hover:bg-blue-50/50"
                          >
                            <td className="whitespace-nowrap px-6 py-5 font-semibold text-slate-700">
                              {transaction.trans_num}
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 font-semibold text-slate-900">
                              {transaction.merchant}
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-sm text-slate-600">
                              {transaction.category}
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-right font-semibold tabular-nums text-slate-900">
                              ${Number(transaction.amt).toFixed(2)}
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-center">
                              <span
                                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                  Number(transaction.is_fraud) === 1
                                    ? "bg-red-100 text-red-700"
                                    : "bg-emerald-100 text-emerald-700"
                                }`}
                              >
                                {Number(transaction.is_fraud) === 1
                                  ? "Fraudulent"
                                  : "Legitimate"}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-6 py-5 text-sm text-slate-600">
                              {transaction.trans_date_trans_time}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <footer className="flex flex-wrap items-center justify-between gap-2 pb-3 text-sm text-slate-500">
                <span>
                  © 2026 RiskPulse Intelligence. All rights reserved.
                </span>

                <span>Powered by CatBoost machine learning</span>
              </footer>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <h3 className="text-xl font-bold text-slate-900">
                {activePage}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                This section is not implemented yet.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function MetricCard({
  title,
  value,
  change,
  positive,
  icon: Icon,
  color,
  note,
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    red: "bg-red-50 text-red-600",
    amber: "bg-amber-50 text-amber-600",
    green: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>

        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[color]}`}
        >
          <Icon size={19} />
        </div>
      </div>

      <p className="mt-5 text-[29px] font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <div className="mt-3 flex items-center gap-1.5 text-xs">
        {positive ? (
          <ArrowUpRight size={14} className="text-emerald-500" />
        ) : (
          <ArrowDownRight size={14} className="text-red-500" />
        )}

        <span
          className={
            positive
              ? "font-semibold text-emerald-600"
              : "font-semibold text-red-600"
          }
        >
          {change}
        </span>

        <span className="text-slate-500">{note}</span>
      </div>
    </div>
  );
}

export default App;
