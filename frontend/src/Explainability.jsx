
import { BrainCircuit, Info, CheckCircle2 } from "lucide-react";

const visualizations = [
  {
    title: "Feature Importance",
    description:
      "Ranks the features according to their contribution to the trained CatBoost model.",
    image: "/shap_feature_importance.png",
    insight: "Global view of the features influencing fraud detection.",
  },
  {
    title: "SHAP Summary Plot",
    description:
      "Shows how feature values influence predictions across the evaluated transactions.",
    image: "/shap_beeswarm.png",
    insight: "Displays the distribution and direction of feature impacts.",
  },
  {
    title: "Individual Prediction Explanation",
    description:
      "Illustrates how individual feature contributions influence a specific model prediction.",
    image: "/shap_waterfall.png",
    insight: "Explains how feature contributions move a prediction from its baseline.",
  },
];

export default function Explainability() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Model Explainability
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Understand the factors influencing RiskPulse fraud predictions.
        </p>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-5">
        <div className="flex gap-3">
          <BrainCircuit
            className="mt-0.5 shrink-0 text-blue-600"
            size={22}
          />
          <div>
            <h3 className="font-semibold text-slate-900">
              Explainable AI powered by SHAP
            </h3>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              SHAP (SHapley Additive exPlanations) explains how individual
              features contribute to machine learning predictions. These
              visualizations were generated using the trained CatBoost model.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 border-t border-blue-100 pt-4 text-sm text-slate-600">
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600" />
            Trained model visualizations
          </span>
          <span className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-600" />
            SHAP-based explanations
          </span>
        </div>
      </div>

      {visualizations.map((item) => (
        <section
          key={item.title}
          className="overflow-hidden rounded-xl border border-slate-200 bg-white"
        >
          <div className="border-b border-slate-100 p-5">
            <h3 className="font-semibold text-slate-900">
              {item.title}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {item.description}
            </p>
          </div>

          <div className="bg-slate-50 p-4 md:p-6">
            <img
              src={item.image}
              alt={item.title}
              className="mx-auto h-auto w-full max-w-5xl rounded-lg object-contain"
              loading="lazy"
            />
          </div>

          <div className="flex items-start gap-2 border-t border-slate-100 px-5 py-4">
            <Info size={16} className="mt-0.5 shrink-0 text-blue-500" />
            <p className="text-xs leading-5 text-slate-500">
              {item.insight}
            </p>
          </div>
        </section>
      ))}
    </div>
  );
}
