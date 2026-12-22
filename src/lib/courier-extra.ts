// Additional Courier & Fraud Aggregator API Clients (Pathao, RedX, BD Courier)

export async function checkBdCourierFraud(phone: string) {
  const apiKey = process.env.BD_COURIER_API_KEY;
  if (!apiKey) return { skipped: true };
  const res = await fetch("https://bdcourier.com/api/courier-check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ phone }),
  });
  return res.json();
}

export async function createPathaoOrder(payload: Record<string, unknown>) {
  const token = process.env.PATHAO_API_KEY;
  if (!token) return { skipped: true };
  const res = await fetch("https://api-hermes.pathao.com/aladdin/api/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function createRedxParcel(payload: Record<string, unknown>) {
  const token = process.env.REDX_API_KEY;
  if (!token) return { skipped: true };
  const res = await fetch("https://openapi.redx.com.bd/v1.0.0-beta/parcel", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "API-ACCESS-TOKEN": `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
}
