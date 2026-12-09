// SakuRapi Cloud OS v4.0 — Real-Time Mayar.id Payment Webhook (Supabase Edge Function)
// Receives Mayar.id `payment.received` POST events, validates webhook secret token,
// records transaction idempotently in `public.fin_payments`, generates unique Pro license,
// and auto-upgrades matching buyer accounts in `public.fin_accounts`.

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Mayar-Token, X-Callback-Token"
};

const jsonResponse = (body: Record<string, unknown>, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS }
  });

const constantTimeEqual = (a: string, b: string): boolean => {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

const isPaidEvent = (eventName: string, data: Record<string, unknown>): boolean => {
  const ev = eventName.toLowerCase();
  if (ev === "payment.received" || ev === "payment.success" || ev === "payment.paid") {
    const st = data.status;
    if (st === false || String(st).toLowerCase() === "failed" || String(st).toLowerCase() === "expired") {
      return false;
    }
    return true;
  }
  return false;
};

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method === "GET") {
    return jsonResponse({
      ok: true,
      service: "sakurapi-mayar-webhook",
      status: "ready",
      accepts: ["payment.received", "testing"]
    });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  const expectedToken = Deno.env.get("MAYAR_WEBHOOK_TOKEN") || "";
  const url = new URL(req.url);
  const providedToken =
    url.searchParams.get("token") ||
    req.headers.get("x-mayar-token") ||
    req.headers.get("x-callback-token") ||
    "";

  if (!expectedToken || !constantTimeEqual(providedToken, expectedToken)) {
    return jsonResponse({ ok: false, error: "Unauthorized webhook token" }, 401);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const eventName = String(payload.event || payload.type || "").trim();
  const data = (payload.data && typeof payload.data === "object"
    ? payload.data
    : payload) as Record<string, unknown>;

  if (eventName.toLowerCase() === "testing" || payload.testing === true) {
    return jsonResponse({
      ok: true,
      mode: "testing",
      message: "Koneksi Webhook Mayar.id -> SakuRapi Supabase Cloud berhasil diverifikasi."
    });
  }

  if (!isPaidEvent(eventName, data)) {
    return jsonResponse({
      ok: true,
      ignored: true,
      event: eventName || "unknown",
      message: "Event dicatat tetapi bukan konfirmasi pelunasan."
    });
  }

  const customerObj = (data.customer && typeof data.customer === "object"
    ? data.customer
    : {}) as Record<string, unknown>;
  const productObj = (data.product && typeof data.product === "object"
    ? data.product
    : {}) as Record<string, unknown>;

  const customerEmail = String(
    data.customerEmail || customerObj.email || data.email || payload.customerEmail || ""
  ).trim().toLowerCase();

  if (!customerEmail || !customerEmail.includes("@")) {
    return jsonResponse({ ok: false, error: "Missing valid customerEmail in payload" }, 422);
  }

  const customerName = String(
    data.customerName || customerObj.name || data.name || customerEmail.split("@")[0]
  ).trim();
  const customerMobile = String(
    data.customerMobile || customerObj.mobile || data.mobile || ""
  ).trim();
  const txId = String(
    data.id || data.transactionId || data.paymentId || `mayar_${Date.now()}`
  ).trim();
  const amount = Math.round(Number(data.amount ?? data.totalAmount ?? 49000) || 49000);
  const productName = String(
    data.productName || productObj.name || "SakuRapi Cloud OS v4.0"
  ).trim();

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: "Supabase runtime secrets unavailable" }, 500);
  }

  const rpcRes = await fetch(`${supabaseUrl}/rest/v1/rpc/fin_record_mayar_payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`
    },
    body: JSON.stringify({
      p_event: eventName || "payment.received",
      p_tx_id: txId,
      p_email: customerEmail,
      p_name: customerName,
      p_mobile: customerMobile,
      p_amount: amount,
      p_product_name: productName,
      p_raw_payload: payload
    })
  });

  const rpcJson = await rpcRes.json().catch(() => ({}));
  if (!rpcRes.ok) {
    return jsonResponse(
      { ok: false, error: "Failed to persist Mayar payment", detail: rpcJson },
      500
    );
  }

  return jsonResponse({
    ok: true,
    event: eventName,
    result: rpcJson
  });
});
