// SakuRapi Cloud OS — Real-Time Lynk.id Payment Webhook (Supabase Edge Function, Hardened)
// 1. Strict X-Lynk-Signature = SHA256(String(grandTotal) + refId + message_id + LYNK_MERCHANT_KEY)
// 2. Validates minimum paid amount (>= Rp 5.000) and product match ("sakurapi")
// 3. Records paid transaction idempotently in public.fin_payments, mints 48-bit license, extends pro_expires_at (+31d)

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Lynk-Signature",
};

const MIN_PRO_PRICE_IDR = 5000;

const jsonResponse = (body: Record<string, unknown>, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS },
  });

const constantTimeEqual = (a: string, b: string): boolean => {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
};

const sha256Hex = async (input: string): Promise<string> => {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

const isPaidEvent = (eventName: string, messageAction: string): boolean => {
  const ev = eventName.toLowerCase();
  const act = messageAction.toUpperCase();
  if (act && act !== "SUCCESS" && act !== "PAID" && act !== "COMPLETED") {
    return false;
  }
  return (
    ev === "payment.received" ||
    ev === "payment.success" ||
    ev === "payment.paid" ||
    ev === "order.paid" ||
    ev === "order.completed"
  );
};

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method === "GET") {
    return jsonResponse({
      ok: true,
      service: "sakurapi-lynk-webhook",
      status: "ready",
      accepts: ["payment.received"],
    });
  }

  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  const merchantKey = (Deno.env.get("LYNK_MERCHANT_KEY") || "").trim();
  if (!merchantKey) {
    return jsonResponse({ ok: false, error: "Webhook merchant key not configured" }, 503);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON payload" }, 400);
  }

  const eventName = String(payload.event || payload.type || "").trim();
  const data = (
    payload.data && typeof payload.data === "object" ? payload.data : {}
  ) as Record<string, unknown>;
  const messageId = String(data.message_id ?? payload.message_id ?? "").trim();
  const messageAction = String(data.message_action ?? payload.message_action ?? "").trim();
  const msgData = (
    data.message_data && typeof data.message_data === "object" ? data.message_data : data
  ) as Record<string, unknown>;

  const refId = String(msgData.refId ?? msgData.ref_id ?? msgData.reference ?? "").trim();
  const totals = (
    msgData.totals && typeof msgData.totals === "object" ? msgData.totals : {}
  ) as Record<string, unknown>;
  const rawGrandTotal = totals.grandTotal ?? msgData.grandTotal ?? msgData.amount ?? "";
  const amountStr =
    rawGrandTotal === "" || rawGrandTotal === null || rawGrandTotal === undefined
      ? ""
      : String(rawGrandTotal);

  const receivedSig = (req.headers.get("x-lynk-signature") || "").trim().toLowerCase();
  if (!receivedSig) {
    return jsonResponse({ ok: false, error: "Missing X-Lynk-Signature header" }, 401);
  }

  const expectedSig = await sha256Hex(`${amountStr}${refId}${messageId}${merchantKey}`);
  if (!constantTimeEqual(receivedSig, expectedSig)) {
    return jsonResponse({ ok: false, error: "Invalid X-Lynk-Signature" }, 401);
  }

  if (
    eventName.toLowerCase() === "testing" ||
    eventName.toLowerCase() === "test" ||
    payload.testing === true
  ) {
    return jsonResponse({
      ok: true,
      mode: "testing",
      message: "Koneksi Webhook Lynk.id -> SakuRapi Supabase Cloud berhasil diverifikasi.",
    });
  }

  if (!isPaidEvent(eventName, messageAction)) {
    return jsonResponse({
      ok: true,
      ignored: true,
      event: eventName || "unknown",
      action: messageAction || "none",
      message: "Event dicatat tetapi bukan konfirmasi pelunasan.",
    });
  }

  const customer = (
    msgData.customer && typeof msgData.customer === "object" ? msgData.customer : {}
  ) as Record<string, unknown>;
  const customerEmail = String(
    customer.email ?? msgData.customerEmail ?? msgData.email ?? ""
  )
    .trim()
    .toLowerCase();

  if (!customerEmail || !customerEmail.includes("@")) {
    return jsonResponse({ ok: false, error: "Missing valid customer email in Lynk payload" }, 422);
  }

  if (
    customerEmail === "user@lynk.id" ||
    customerEmail === "test@example.com" ||
    customerEmail === "testing@lynk.id" ||
    refId === "13f8d23beeb2aacbbc01c94060cc9999" ||
    refId.toLowerCase().startsWith("test")
  ) {
    return jsonResponse({
      ok: true,
      mode: "lynk_test_ping",
      refId,
      customerEmail,
      message: "Webhook Lynk.id Test URL terverifikasi (X-Lynk-Signature valid).",
    });
  }

  const grandTotal = Math.round(Number(rawGrandTotal));
  const totalPrice = Math.round(Number(totals.totalPrice ?? msgData.totalPrice ?? 0));
  const discount = Math.round(Number(totals.discount ?? msgData.discount ?? 0));
  const isOfficialFullVoucher =
    Number.isFinite(grandTotal) &&
    grandTotal === 0 &&
    Number.isFinite(totalPrice) &&
    totalPrice >= MIN_PRO_PRICE_IDR &&
    Number.isFinite(discount) &&
    discount >= MIN_PRO_PRICE_IDR;
  const amount = isOfficialFullVoucher ? totalPrice : grandTotal;

  if (!Number.isFinite(grandTotal) || grandTotal < 0 || !Number.isFinite(amount) || amount < MIN_PRO_PRICE_IDR) {
    return jsonResponse({
      ok: true,
      ignored: true,
      reason: "amount_below_minimum",
      amount: Number.isFinite(grandTotal) ? grandTotal : 0,
      minRequired: MIN_PRO_PRICE_IDR,
    });
  }

  const items = Array.isArray(msgData.items) ? msgData.items : [];
  const itemTitles = items
    .map((it) =>
      it && typeof it === "object"
        ? String((it as Record<string, unknown>).title ?? (it as Record<string, unknown>).name ?? "").trim()
        : ""
    )
    .filter(Boolean);
  const rawProductName = String(itemTitles[0] ?? msgData.productName ?? "").trim();
  const matchesSakuRapi =
    itemTitles.some((t) => t.toLowerCase().includes("sakurapi")) ||
    rawProductName.toLowerCase().includes("sakurapi");

  if (!matchesSakuRapi) {
    return jsonResponse({
      ok: true,
      ignored: true,
      reason: "unrelated_product",
      productName: rawProductName || "unknown",
    });
  }

  const customerName = String(
    customer.name ?? msgData.customerName ?? customerEmail.split("@")[0]
  ).trim();
  const customerMobile = String(customer.phone ?? customer.mobile ?? "").trim();
  const productName = rawProductName || "SakuRapi Cloud OS Pro Bulanan";
  const txId = refId ? `lynk_${refId}` : `lynk_${messageId || Date.now()}`;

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
      Authorization: `Bearer ${serviceRoleKey}`,
    },
    body: JSON.stringify({
      p_event: `lynk:${eventName || "payment.received"}`,
      p_tx_id: txId,
      p_email: customerEmail,
      p_name: customerName,
      p_mobile: customerMobile,
      p_amount: amount,
      p_product_name: productName,
      p_raw_payload: payload,
    }),
  });

  const rpcJson = await rpcRes.json().catch(() => ({}));
  if (!rpcRes.ok) {
    return jsonResponse(
      { ok: false, error: "Failed to persist Lynk.id payment", detail: rpcJson },
      500
    );
  }

  return jsonResponse({
    ok: true,
    provider: "lynk.id",
    event: eventName,
    result: rpcJson,
  });
});
