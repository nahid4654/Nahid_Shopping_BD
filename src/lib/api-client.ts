// Typed frontend API client for Nahid Shopping Bd — connects every view to real API routes
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data as T;
}

export const NahidApi = {
  // Storefront
  getProducts: () => apiFetch<{ products: any[] }>("/api/products"),
  searchBanglish: (q: string) => apiFetch<{ results: any[] }>(`/api/search?q=${encodeURIComponent(q)}`),
  validateCoupon: (code: string, subtotal: number) =>
    apiFetch<{ valid: boolean; discount: number; error?: string }>(`/api/coupons?code=${encodeURIComponent(code)}&subtotal=${subtotal}`),
  createOrder: (payload: Record<string, unknown>) =>
    apiFetch<{ order: any }>("/api/orders", { method: "POST", body: JSON.stringify(payload) }),
  saveIncomplete: (payload: Record<string, unknown>) =>
    apiFetch("/api/incomplete", { method: "POST", body: JSON.stringify(payload) }),
  trackOrder: (orderNo: string, phone: string) =>
    apiFetch<{ order: any }>(`/api/orders/track?orderNo=${encodeURIComponent(orderNo)}&phone=${encodeURIComponent(phone)}`),

  // Admin
  login: (email: string, password: string) =>
    apiFetch<{ user: any }>("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  logout: () => apiFetch<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  getOrders: (status = "ALL", q = "") =>
    apiFetch<{ orders: any[] }>(`/api/orders?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}`),
  updateOrder: (id: string, payload: Record<string, unknown>) =>
    apiFetch<{ order: any }>(`/api/orders/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteOrder: (id: string) => apiFetch<{ ok: boolean }>(`/api/orders/${id}`, { method: "DELETE" }),
  bookSteadfast: (orderId: string) =>
    apiFetch<{ trackingCode: string }>("/api/courier/steadfast", { method: "POST", body: JSON.stringify({ orderId }) }),
  createProduct: (payload: Record<string, unknown>) =>
    apiFetch<{ product: any }>("/api/products", { method: "POST", body: JSON.stringify(payload) }),
  deleteProduct: (id: string) =>
    apiFetch<{ ok: boolean; deletedId: string }>(`/api/products/${id}`, { method: "DELETE" }),
  bulkDeleteProducts: (ids: string[]) =>
    apiFetch<{ ok: boolean; deletedCount: number }>("/api/products", { method: "DELETE", body: JSON.stringify({ ids }) }),
  deleteAllSampleProducts: () =>
    apiFetch<{ ok: boolean; deletedCount: number }>("/api/products", { method: "DELETE", body: JSON.stringify({ deleteAllSample: true }) }),
  getExpenses: () => apiFetch<{ expenses: any[]; total: number }>("/api/expenses"),
  addExpense: (payload: Record<string, unknown>) =>
    apiFetch<{ expense: any }>("/api/expenses", { method: "POST", body: JSON.stringify(payload) }),
  getReviews: (status = "ALL") => apiFetch<{ reviews: any[] }>(`/api/reviews?status=${status}`),
  updateReview: (payload: Record<string, unknown>) =>
    apiFetch<{ review: any }>("/api/reviews", { method: "PATCH", body: JSON.stringify(payload) }),
  getCoupons: () => apiFetch<{ coupons: any[] }>("/api/coupons"),
  createCoupon: (payload: Record<string, unknown>) =>
    apiFetch<{ coupon: any }>("/api/coupons", { method: "POST", body: JSON.stringify(payload) }),
  getPL: (range = "month") => apiFetch<{ waterfall: any; orderCount: number }>(`/api/pl?range=${range}`),
};
