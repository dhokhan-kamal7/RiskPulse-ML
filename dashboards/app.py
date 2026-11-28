import streamlit as st
import pandas as pd
import altair as alt

st.set_page_config(
    page_title="RiskPulse | Intelligence",
    page_icon="🛡️",
    layout="wide",
    initial_sidebar_state="expanded"
)


def html(markup: str):
    """Render HTML without Markdown turning indented lines into code blocks."""
    st.markdown(
        "".join(line.strip() for line in markup.splitlines()),
        unsafe_allow_html=True
    )


# ---------------- ICONS (inline SVG, stroke-based) ----------------

ICONS = {
    "shield": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    "flow": '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/>'
            '<polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    "alert": '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>'
             '<line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    "percent": '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/>'
               '<circle cx="17.5" cy="17.5" r="2.5"/>',
    "award": '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
    "box": '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>'
           '<polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
}


def icon(name: str, size: int = 18) -> str:
    return (
        f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" '
        f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
        f'stroke-linejoin="round">{ICONS[name]}</svg>'
    )


# ---------------- DESIGN SYSTEM ----------------

html("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

:root {
    --navy-900: #0B1424;
    --navy-800: #111D31;
    --navy-700: #1A2840;
    --teal: #0D9488;
    --teal-500: #14B8A6;
    --teal-300: #35C9AE;
    --teal-50: #E8F6F3;
    --bg: #F4F6F9;
    --surface: #FFFFFF;
    --text: #0F1B2D;
    --text-2: #42526B;
    --muted: #7C8AA0;
    --border: #E4E9F0;
    --red: #DC2626;
    --red-50: #FDECEC;
    --amber: #B45309;
    --amber-50: #FEF3E2;
    --blue: #2563EB;
    --blue-50: #EAF1FE;
    --shadow: 0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06);
}

html, body, [class*="css"] {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    font-feature-settings: "tnum" 1, "cv11" 1;
}

.stApp { background: var(--bg); }

header[data-testid="stHeader"] { background: transparent; }
[data-testid="stToolbar"], #MainMenu, footer { visibility: hidden; }

.block-container {
    max-width: 1480px;
    padding: 1.6rem 2.6rem 3rem 2.6rem;
}

/* ---------- Sidebar ---------- */

[data-testid="stSidebar"] {
    background: linear-gradient(180deg, var(--navy-800) 0%, var(--navy-900) 100%);
    border-right: 1px solid #1E2C44;
}

[data-testid="stSidebar"] p,
[data-testid="stSidebar"] span,
[data-testid="stSidebar"] label {
    color: #B7C3D4;
}

[data-testid="stSidebar"] hr {
    border-color: #1F2E47;
    margin: 22px 0;
}

.brand {
    display: flex;
    align-items: center;
    gap: 11px;
    margin: 6px 0 2px 0;
}

.brand-mark {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: linear-gradient(135deg, #14B8A6, #0D9488);
    color: #FFFFFF;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 14px rgba(20,184,166,.35);
}

.brand-name {
    font-size: 21px;
    font-weight: 800;
    letter-spacing: -.6px;
    color: #FFFFFF;
    line-height: 1.1;
}

.brand-name span { color: var(--teal-300); }

.brand-sub {
    color: #6F819B;
    font-size: 9.5px;
    font-weight: 600;
    letter-spacing: 1.8px;
    margin-top: 3px;
}

.menu-label {
    color: #5F718B;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 1.6px;
    margin: 34px 0 10px 4px;
}

/* Radio styled as navigation menu */
[data-testid="stSidebar"] [role="radiogroup"] { gap: 3px; }

[data-testid="stSidebar"] [role="radiogroup"] label {
    width: 100%;
    margin: 0;
    padding: 9px 12px;
    border-radius: 8px;
    cursor: pointer;
    transition: background .15s ease;
}

[data-testid="stSidebar"] [role="radiogroup"] label > div:first-child { display: none; }

[data-testid="stSidebar"] [role="radiogroup"] label p {
    font-size: 13.5px;
    font-weight: 500;
    color: #A9B6C8;
}

[data-testid="stSidebar"] [role="radiogroup"] label:hover {
    background: rgba(255,255,255,.04);
}

[data-testid="stSidebar"] [role="radiogroup"] label:has(input:checked) {
    background: rgba(53,201,174,.11);
    box-shadow: inset 3px 0 0 var(--teal-300);
}

[data-testid="stSidebar"] [role="radiogroup"] label:has(input:checked) p {
    color: #FFFFFF;
    font-weight: 600;
}

.status-card {
    background: rgba(255,255,255,.03);
    border: 1px solid #1F2E47;
    border-radius: 10px;
    padding: 12px 14px;
}

.status-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 12px;
    color: #A9B6C8;
    padding: 4px 0;
}

.status-row b { color: #E2E8F0; font-weight: 600; }

.dot {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #34D399;
    box-shadow: 0 0 0 3px rgba(52,211,153,.18);
    margin-right: 8px;
}

.sidebar-footer {
    color: #55667F;
    font-size: 11px;
    margin-top: 28px;
    line-height: 1.7;
}

/* ---------- Page header ---------- */

.page-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    padding-bottom: 20px;
    margin-bottom: 24px;
    border-bottom: 1px solid var(--border);
}

.breadcrumb {
    color: var(--muted);
    font-size: 12px;
    font-weight: 500;
}

.breadcrumb b { color: var(--teal); font-weight: 600; }

.page-title {
    color: var(--text);
    font-size: 27px;
    font-weight: 700;
    letter-spacing: -.8px;
    margin-top: 6px;
}

.page-description {
    color: var(--muted);
    font-size: 13.5px;
    margin-top: 5px;
}

.header-actions { display: flex; gap: 8px; align-items: center; }

.pill {
    display: inline-flex;
    align-items: center;
    padding: 6px 12px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 600;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-2);
}

.pill-live {
    background: #ECFDF5;
    border-color: #C9F0DD;
    color: #047857;
}

.pill-live .dot { background: #10B981; box-shadow: 0 0 0 3px rgba(16,185,129,.18); }

/* ---------- KPI cards ---------- */

.kpi {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 18px 20px;
    box-shadow: var(--shadow);
    height: 100%;
}

.kpi-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.kpi-label {
    color: var(--muted);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: .7px;
    text-transform: uppercase;
}

.kpi-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.tone-blue  .kpi-icon { background: var(--blue-50);  color: var(--blue); }
.tone-red   .kpi-icon { background: var(--red-50);   color: var(--red); }
.tone-amber .kpi-icon { background: var(--amber-50); color: var(--amber); }
.tone-teal  .kpi-icon { background: var(--teal-50);  color: var(--teal); }

.kpi-value {
    color: var(--text);
    font-size: 28px;
    font-weight: 700;
    letter-spacing: -.9px;
    margin-top: 12px;
}

.kpi-description {
    color: var(--muted);
    font-size: 12px;
    margin-top: 4px;
}

/* ---------- Sections & panels ---------- */

.section-head { margin: 34px 0 14px 0; }

.section-title {
    color: var(--text);
    font-size: 16px;
    font-weight: 700;
    letter-spacing: -.2px;
}

.section-description {
    color: var(--muted);
    font-size: 12.5px;
    margin-top: 3px;
}

.st-key-f1_panel,
.st-key-benchmark_panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 20px 22px 12px 22px;
    box-shadow: var(--shadow);
}

.panel-title {
    color: var(--text);
    font-size: 14px;
    font-weight: 700;
}

.panel-subtitle {
    color: var(--muted);
    font-size: 12px;
    margin-top: 2px;
    margin-bottom: 8px;
}

/* ---------- Highlight card ---------- */

.highlight {
    background: radial-gradient(120% 120% at 100% 0%, #16424A 0%, #0F2236 55%, #0B1828 100%);
    border-radius: 12px;
    padding: 22px 24px;
    color: #FFFFFF;
    height: 100%;
    min-height: 340px;
    box-shadow: 0 10px 30px rgba(11,24,40,.18);
}

.hl-eyebrow {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #8FB3BE;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 1.4px;
}

.hl-name {
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -.5px;
    margin-top: 14px;
}

.hl-score {
    color: #5EEAD4;
    font-size: 42px;
    font-weight: 800;
    letter-spacing: -1.5px;
    margin-top: 6px;
    line-height: 1;
}

.hl-caption {
    color: #93AAB8;
    font-size: 12px;
    margin-top: 8px;
}

.hl-divider {
    height: 1px;
    background: rgba(255,255,255,.09);
    margin: 20px 0 14px 0;
}

.hl-metric { margin-top: 12px; }

.hl-row {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: #C3D3DC;
    margin-bottom: 6px;
}

.hl-row b { color: #FFFFFF; font-weight: 600; }

.hl-track {
    height: 5px;
    border-radius: 99px;
    background: rgba(255,255,255,.08);
    overflow: hidden;
}

.hl-fill {
    height: 100%;
    border-radius: 99px;
    background: linear-gradient(90deg, #14B8A6, #5EEAD4);
}

/* ---------- Empty state (placeholder pages) ---------- */

.empty {
    background: var(--surface);
    border: 1px dashed #CFD8E3;
    border-radius: 12px;
    padding: 56px 24px;
    text-align: center;
}

.empty-icon {
    width: 48px;
    height: 48px;
    margin: 0 auto 14px auto;
    border-radius: 12px;
    background: var(--teal-50);
    color: var(--teal);
    display: flex;
    align-items: center;
    justify-content: center;
}

.empty-title {
    color: var(--text);
    font-size: 15px;
    font-weight: 700;
}

.empty-text {
    color: var(--muted);
    font-size: 13px;
    margin-top: 5px;
}

.empty-tag {
    display: inline-block;
    margin-top: 16px;
    padding: 4px 10px;
    border-radius: 6px;
    background: #F1F4F8;
    color: var(--text-2);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: .4px;
}

/* ---------- Widgets ---------- */

div[data-testid="stDataFrame"] {
    border: 1px solid var(--border);
    border-radius: 10px;
    overflow: hidden;
}

.stButton button {
    background: var(--teal);
    color: #FFFFFF;
    border: none;
    border-radius: 8px;
    font-weight: 600;
    padding: .5rem 1.1rem;
}

.stButton button:hover {
    background: #0B7C73;
    color: #FFFFFF;
}

.app-footer {
    color: var(--muted);
    font-size: 11.5px;
    text-align: center;
    margin-top: 40px;
    padding-top: 18px;
    border-top: 1px solid var(--border);
}
</style>
""")


# ---------------- UI HELPERS ----------------

def page_header(section: str, title: str, description: str):
    html(f"""
    <div class="page-header">
        <div>
            <div class="breadcrumb">RiskPulse &nbsp;/&nbsp; <b>{section}</b></div>
            <div class="page-title">{title}</div>
            <div class="page-description">{description}</div>
        </div>
        <div class="header-actions">
            <span class="pill">Model v1.0.0</span>
            <span class="pill pill-live"><span class="dot"></span>System online</span>
        </div>
    </div>
    """)


def section_header(title: str, description: str):
    html(f"""
    <div class="section-head">
        <div class="section-title">{title}</div>
        <div class="section-description">{description}</div>
    </div>
    """)


def kpi_card(label: str, value: str, description: str, icon_name: str, tone: str):
    html(f"""
    <div class="kpi tone-{tone}">
        <div class="kpi-top">
            <div class="kpi-label">{label}</div>
            <div class="kpi-icon">{icon(icon_name)}</div>
        </div>
        <div class="kpi-value">{value}</div>
        <div class="kpi-description">{description}</div>
    </div>
    """)


def empty_state(title: str, message: str, tag: str, icon_name: str = "box"):
    html(f"""
    <div class="empty">
        <div class="empty-icon">{icon(icon_name, 22)}</div>
        <div class="empty-title">{title}</div>
        <div class="empty-text">{message}</div>
        <div class="empty-tag">{tag}</div>
    </div>
    """)


# ---------------- SIDEBAR ----------------

with st.sidebar:

    html(f"""
    <div class="brand">
        <div class="brand-mark">{icon("shield", 19)}</div>
        <div>
            <div class="brand-name">Fin<span>Guard</span></div>
            <div class="brand-sub">FINANCIAL INTELLIGENCE</div>
        </div>
    </div>
    """)

    html('<div class="menu-label">WORKSPACE</div>')

    page = st.radio(
        "Navigation",
        [
            "Overview",
            "Fraud Detection",
            "Model Comparison",
            "Explainability",
            "Transaction History"
        ],
        label_visibility="collapsed"
    )

    html('<div class="menu-label">PLATFORM STATUS</div>')

    html("""
    <div class="status-card">
        <div class="status-row"><span><span class="dot"></span>Application</span><b>Running</b></div>
        <div class="status-row"><span>Active model</span><b>CatBoost</b></div>
        <div class="status-row"><span>Environment</span><b>Local</b></div>
    </div>
    """)

    html("""
    <div class="sidebar-footer">
        RiskPulse ML Platform<br>
        Version 1.0.0
    </div>
    """)


# ---------------- MODEL DATA ----------------

performance = pd.DataFrame({
    "Model": [
        "Logistic Regression",
        "Random Forest",
        "XGBoost",
        "LightGBM",
        "CatBoost"
    ],
    "Accuracy": [99.37, 99.85, 99.87, 99.75, 99.98],
    "Precision": [0, 97.46, 93.55, 79.79, 98.72],
    "Recall": [0, 76.75, 84.01, 76.28, 97.73],
    "F1 Score": [0, 85.87, 88.52, 78.00, 98.23]
})

best = performance.loc[performance["F1 Score"].idxmax()]


# ---------------- PAGES ----------------

if page == "Overview":

    page_header(
        "Financial Risk Monitoring",
        "Dashboard Overview",
        "A centralized view of transaction activity, fraud statistics "
        "and machine learning performance."
    )

    # ---------------- KPI CARDS ----------------

    metrics = [
        ("Total transactions", "1,296,675", "Dataset records", "flow", "blue"),
        ("Fraud transactions", "7,506", "Actual fraud records", "alert", "red"),
        ("Fraud rate", "0.58%", "Dataset fraud proportion", "percent", "amber"),
        ("Best model F1", f"{best['F1 Score']:.2f}%", f"{best['Model']} performance", "award", "teal"),
    ]

    cols = st.columns(4, gap="medium")

    for col, (label, value, description, icon_name, tone) in zip(cols, metrics):
        with col:
            kpi_card(label, value, description, icon_name, tone)

    # ---------------- MODEL PERFORMANCE ----------------

    section_header(
        "Model Performance",
        "Benchmark results from the completed model evaluation."
    )

    chart_col, highlight_col = st.columns([1.75, 1], gap="medium")

    with chart_col:
        with st.container(key="f1_panel"):

            html("""
            <div class="panel-title">F1-score comparison</div>
            <div class="panel-subtitle">Performance across five trained classification models</div>
            """)

            chart_df = performance[["Model", "F1 Score"]].copy()
            chart_df["Label"] = chart_df["F1 Score"].map(lambda v: f"{v:.2f}%")

            base = alt.Chart(chart_df).encode(
                y=alt.Y(
                    "Model:N",
                    sort="-x",
                    axis=alt.Axis(
                        title=None, domain=False, ticks=False,
                        labelColor="#42526B", labelFontSize=12,
                        labelFontWeight=500, labelPadding=10
                    )
                ),
                x=alt.X(
                    "F1 Score:Q",
                    scale=alt.Scale(domain=[0, 105]),
                    axis=alt.Axis(
                        title=None, domain=False, ticks=False,
                        gridColor="#EEF2F6", labelColor="#7C8AA0",
                        labelFontSize=11, values=[0, 25, 50, 75, 100],
                        labelExpr="datum.value + '%'"
                    )
                )
            )

            bars = base.mark_bar(cornerRadiusEnd=5, size=20).encode(
                color=alt.condition(
                    alt.datum.Model == best["Model"],
                    alt.value("#0D9488"),
                    alt.value("#C9D3DF")
                ),
                tooltip=[
                    alt.Tooltip("Model:N"),
                    alt.Tooltip("F1 Score:Q", format=".2f", title="F1 Score (%)")
                ]
            )

            labels = base.mark_text(
                align="left", dx=7, fontSize=11.5, fontWeight=600, color="#0F1B2D"
            ).encode(text="Label:N")

            chart = (
                (bars + labels)
                .properties(height=270, background="transparent")
                .configure_view(strokeWidth=0)
                .configure(font="Inter")
            )

            st.altair_chart(chart, width="stretch")

    with highlight_col:
        html(f"""
        <div class="highlight">
            <div class="hl-eyebrow">{icon("award", 14)} TOP PERFORMING MODEL</div>
            <div class="hl-name">{best['Model']}</div>
            <div class="hl-score">{best['F1 Score']:.2f}%</div>
            <div class="hl-caption">F1-score on the held-out test set</div>
            <div class="hl-divider"></div>
            <div class="hl-metric">
                <div class="hl-row"><span>Precision</span><b>{best['Precision']:.2f}%</b></div>
                <div class="hl-track"><div class="hl-fill" style="width:{best['Precision']}%"></div></div>
            </div>
            <div class="hl-metric">
                <div class="hl-row"><span>Recall</span><b>{best['Recall']:.2f}%</b></div>
                <div class="hl-track"><div class="hl-fill" style="width:{best['Recall']}%"></div></div>
            </div>
            <div class="hl-metric">
                <div class="hl-row"><span>Accuracy</span><b>{best['Accuracy']:.2f}%</b></div>
                <div class="hl-track"><div class="hl-fill" style="width:{best['Accuracy']}%"></div></div>
            </div>
        </div>
        """)

    # ---------------- COMPARISON TABLE ----------------

    section_header(
        "Model Benchmark",
        "Evaluation metrics for all five classification models."
    )

    metric_column = lambda name: st.column_config.ProgressColumn(
        name, format="%.2f%%", min_value=0, max_value=100
    )

    st.dataframe(
        performance,
        width="stretch",
        hide_index=True,
        column_config={
            "Model": st.column_config.TextColumn("Model", width="medium"),
            "Accuracy": metric_column("Accuracy"),
            "Precision": metric_column("Precision"),
            "Recall": metric_column("Recall"),
            "F1 Score": metric_column("F1 Score"),
        }
    )


elif page == "Fraud Detection":
    page_header(
        "Risk Operations",
        "Fraud Detection",
        "Analyze individual transactions or upload files for batch prediction."
    )
    empty_state(
        "Prediction interface coming soon",
        "Transaction prediction interface is the next implementation step.",
        "NEXT STEP",
        "shield"
    )

elif page == "Model Comparison":
    page_header(
        "Model Analytics",
        "Model Comparison",
        "Side-by-side evaluation of every trained classifier."
    )
    empty_state(
        "Detailed evaluation in progress",
        "Detailed model evaluation will be implemented here.",
        "PLANNED"
    )

elif page == "Explainability":
    page_header(
        "Model Analytics",
        "Model Explainability",
        "Understand which features drive each fraud prediction."
    )
    empty_state(
        "Explainability module pending",
        "SHAP visualizations will be integrated here.",
        "PLANNED"
    )

elif page == "Transaction History":
    page_header(
        "Records",
        "Transaction History",
        "Search and review previously scored transactions."
    )
    empty_state(
        "History not connected yet",
        "PostgreSQL transaction history will be integrated here.",
        "PLANNED",
        "flow"
    )


html('<div class="app-footer">RiskPulse ML Platform · Version 1.0.0</div>')