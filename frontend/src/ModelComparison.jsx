
import { useEffect, useState } from "react";

import {
  Trophy,
  Target,
  Activity,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

const metrics = [
  { label: "Accuracy", key: "accuracy" },
  { label: "Precision", key: "precision" },
  { label: "Recall", key: "recall" },
  { label: "F1 Score", key: "f1" },
];

function MetricBar({ value = 0 }) {
  const score = Number(value) || 0;

  return (
    <div className="flex items-center gap-3 min-w-[130px]">
      <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-blue-600 transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
        />
      </div>

      <span className="w-14 text-right text-sm font-semibold text-slate-700 tabular-nums">
        {score.toFixed(2)}%
      </span>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, description, color }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Icon size={17} className={color} />
        {label}
      </div>

      <p className="mt-3 text-2xl font-bold text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default function ModelComparison() {
  const [models, setModels] = useState([]);
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadModels() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          "http://127.0.0.1:8000/api/models/comparison"
        );

        if (!response.ok) {
          throw new Error("Unable to load model evaluation data.");
        }

        const data = await response.json();

        if (!Array.isArray(data.models) || data.models.length === 0) {
          throw new Error("No model evaluation results were found.");
        }

        if (!cancelled) {
          setModels(data.models);
          setSource(data.source || "");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadModels();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 size={22} className="animate-spin text-blue-600" />
          <span>Loading model evaluation results...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-3 text-red-700">
          <AlertCircle size={20} />
          <p className="font-semibold">Model data unavailable</p>
        </div>

        <p className="mt-2 text-sm text-red-600">{error}</p>
      </div>
    );
  }

  const bestModel = models.reduce((best, model) =>
    Number(model.f1) > Number(best.f1) ? model : best
  );

  const highestAccuracy = models.reduce((best, model) =>
    Number(model.accuracy) > Number(best.accuracy) ? model : best
  );

  const highestRecall = models.reduce((best, model) =>
    Number(model.recall) > Number(best.recall) ? model : best
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Model Performance Comparison
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Evaluation results for {models.length} machine learning models.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          icon={Trophy}
          label="Best Performing Model"
          value={bestModel.name}
          description={`F1 Score: ${Number(bestModel.f1).toFixed(2)}%`}
          color="text-amber-500"
        />

        <SummaryCard
          icon={Target}
          label="Highest Accuracy"
          value={`${Number(highestAccuracy.accuracy).toFixed(2)}%`}
          description={highestAccuracy.name}
          color="text-blue-600"
        />

        <SummaryCard
          icon={Activity}
          label="Highest Fraud Recall"
          value={`${Number(highestRecall.recall).toFixed(2)}%`}
          description={highestRecall.name}
          color="text-emerald-600"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-5 flex items-center gap-2">
          <BarChart3 size={19} className="text-blue-600" />

          <h3 className="font-semibold text-slate-900">
            Evaluation Metrics
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="pb-4 pr-4">Model</th>

                {metrics.map((metric) => (
                  <th key={metric.key} className="pb-4 px-3">
                    {metric.label}
                  </th>
                ))}

                <th className="pb-4 pl-3">Status</th>
              </tr>
            </thead>

            <tbody>
              {models.map((model) => {
                const isBest = model.name === bestModel.name;

                return (
                  <tr
                    key={model.name}
                    className={`border-b border-slate-100 last:border-0 ${
                      isBest ? "bg-blue-50/60" : ""
                    }`}
                  >
                    <td className="py-5 pr-4">
                      <span className="font-semibold text-slate-800">
                        {model.name}
                      </span>
                    </td>

                    {metrics.map((metric) => (
                      <td key={metric.key} className="px-3 py-5">
                        <MetricBar value={model[metric.key]} />
                      </td>
                    ))}

                    <td className="py-5 pl-3">
                      {isBest ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={13} />
                          Best
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">
                          Evaluated
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-5">
        <h3 className="font-semibold text-slate-900">
          Model Selection: {bestModel.name}
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-600">
          {bestModel.name} achieved the strongest F1 score among the
          evaluated models, with an F1 score of{" "}
          {Number(bestModel.f1).toFixed(2)}% and fraud recall of{" "}
          {Number(bestModel.recall).toFixed(2)}%. It is identified
          automatically as the best-performing model based on F1 score.
          These are original training evaluation results, not
          performance on the later-period test dataset.
        </p>
      </div>

      {source && (
        <p className="text-xs text-slate-400">
          Data source: {source}
        </p>
      )}
    </div>
  );
}
