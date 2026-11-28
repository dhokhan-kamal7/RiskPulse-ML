
const API_BASE_URL = "http://127.0.0.1:8000";

export async function checkApiHealth() {
  const response = await fetch(`${API_BASE_URL}/api/health`);

  if (!response.ok) {
    throw new Error("RiskPulse API is unavailable.");
  }

  return response.json();
}

export async function uploadTransactionsCsv(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/predict/csv`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "CSV prediction failed.");
  }

  return data;
}

export async function getDashboardOverview() {
  const response = await fetch(`${API_BASE_URL}/api/dashboard/overview`);

  if (!response.ok) {
    throw new Error("Failed to load dashboard data.");
  }

  return response.json();
}

export async function getTransactions() {
  const response = await fetch(`${API_BASE_URL}/api/transactions?page=1&page_size=5`);

  if (!response.ok) {
    throw new Error("Failed to load transactions.");
  }

  return response.json();
}
