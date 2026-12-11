// SakuRapi — Real-Time Lynk.id Payment Webhook (Supabase Edge Function, Hardened)
// 1. Strict X-Lynk-Signature = SHA256(String(grandTotal) + refId + message_id + LYNK_MERCHANT_KEY)
// 2. Validates non-empty grandTotal, minimum paid amount (>= Rp 5.000) or verified 100% official voucher, and product match ("sakurapi")
// 3. Records paid transaction idempotently in public.fin_payments, mints 48-bit license, extends pro_expires_at (+31d)

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "https://sakurapi.kimyekaardiansyah.my.id",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Lynk-Signature",
};

const MIN_PRO_PRICE_IDR = 5000;
const MAX_BODY_BYTES = 262_144;
const EMAIL_RE =
  /^[^\s@<>(),;:"[\]\\]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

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

const isValidEmail = (email: string): boolean => {
  if (!email || email.length > 254) return false;
  if (/[\u0000-\u001F\u007F]/.test(email) || email.includes("..")) return false;
  return EMAIL_RE.test(email);
};

async function readBodyWithLimit(
  req: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; tooLarge: boolean }> {
  const contentLength = Number(req.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return { ok: false, tooLarge: true };
  }
  if (!req.body) return { ok: true, text: "" };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, tooLarge: true };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, tooLarge: false };
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(merged) };
}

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

  const rawRead = await readBodyWithLimit(req, MAX_BODY_BYTES);
  if (!rawRead.ok) {
    return jsonResponse(
      { ok: false, error: rawRead.tooLarge ? "Payload too large" : "Failed to read request body" },
      rawRead.tooLarge ? 413 : 400,
    );
  }

  let payload: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawRead.text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Non-object JSON");
    }
    payload = parsed as Record<string, unknown>;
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
  const rawGrandTotal =
    totals.grandTotal ?? totals.grand_total ?? msgData.grandTotal ?? msgData.grand_total ?? msgData.amount ?? "";
  const amountStr =
    rawGrandTotal === "" || rawGrandTotal === null || rawGrandTotal === undefined
      ? ""
      : String(rawGrandTotal).trim();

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
      message: "Koneksi Webhook Lynk.id -> SakuRapi berhasil diverifikasi.",
    });
  }

  if (!isPaidEvent(eventName, messageAction)) {
    console.log(JSON.stringify({ tag: "lynk_webhook_ignored", reason: "not_paid_event", eventName, messageAction }));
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

  if (!isValidEmail(customerEmail)) {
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

  if (!refId && !messageId) {
    return jsonResponse({ ok: false, error: "Missing transaction identifier (refId or message_id)" }, 422);
  }

  const items = Array.isArray(msgData.items) ? msgData.items : [];
  const itemTitles = items
    .map((it) => {
      if (!it || typeof it !== "object") return "";
      const row = it as Record<string, unknown>;
      return String(row.title ?? row.name ?? row.product_name ?? row.productTitle ?? "").trim();
    })
    .filter(Boolean);
  const itemPriceSum = items.reduce((acc, it) => {
    if (!it || typeof it !== "object") return acc;
    const row = it as Record<string, unknown>;
    const price = Number(row.price ?? row.unit_price ?? row.amount ?? 0);
    const qty = Math.max(1, Number(row.qty ?? row.quantity ?? 1) || 1);
    return Number.isFinite(price) && price > 0 ? acc + Math.round(price * qty) : acc;
  }, 0);

  // Explicitly require non-empty grandTotal so Number("") !== 0 coercion cannot forge a 100% voucher.
  // Because X-Lynk-Signature (with LYNK_MERCHANT_KEY) is already verified above, a signed grandTotal === 0
  // on a >= Rp 5.000 SakuRapi product (via totals.totalPrice, totals.total_price, or items price sum, or explicit
  // voucher/discount fields) is an authentic 100% merchant voucher order from Lynk.id.
  const hasGrandTotal = amountStr !== "";
  const parsedGrandTotal = hasGrandTotal ? Number(amountStr) : Number.NaN;
  const grandTotal = Number.isFinite(parsedGrandTotal) ? Math.round(parsedGrandTotal) : Number.NaN;
  const rawTotalPrice = Math.round(
    Number(totals.totalPrice ?? totals.total_price ?? msgData.totalPrice ?? msgData.total_price ?? 0)
  );
  const totalPrice = Math.max(
    Number.isFinite(rawTotalPrice) ? rawTotalPrice : 0,
    itemPriceSum
  );
  const rawDiscount = Math.abs(
    Math.round(
      Number(
        totals.discount ??
          totals.voucher ??
          totals.voucherDiscount ??
          totals.voucher_discount ??
          totals.couponDiscount ??
          totals.promoDiscount ??
          msgData.discount ??
          0
      )
    )
  );
  const effectiveListPrice = Math.max(totalPrice, Number.isFinite(rawDiscount) ? rawDiscount : 0);
  const isOfficialFullVoucher =
    hasGrandTotal &&
    Number.isFinite(grandTotal) &&
    grandTotal === 0 &&
    effectiveListPrice >= MIN_PRO_PRICE_IDR;
  const amount = isOfficialFullVoucher ? effectiveListPrice : grandTotal;

  if (!Number.isFinite(grandTotal) || grandTotal < 0 || !Number.isFinite(amount) || amount < MIN_PRO_PRICE_IDR) {
    console.log(
      JSON.stringify({
        tag: "lynk_webhook_ignored",
        reason: "amount_below_minimum",
        amountStr,
        grandTotal,
        rawTotalPrice,
        itemPriceSum,
        rawDiscount,
        totalsKeys: Object.keys(totals),
      })
    );
    return jsonResponse({
      ok: true,
      ignored: true,
      reason: "amount_below_minimum",
      amount: Number.isFinite(grandTotal) ? grandTotal : 0,
      minRequired: MIN_PRO_PRICE_IDR,
    });
  }

  const rawProductName = String(
    itemTitles[0] ?? msgData.productName ?? msgData.product_name ?? ""
  ).trim();
  const matchesSakuRapi =
    itemTitles.some((t) => t.toLowerCase().includes("sakurapi")) ||
    rawProductName.toLowerCase().includes("sakurapi");

  if (!matchesSakuRapi) {
    console.log(
      JSON.stringify({
        tag: "lynk_webhook_ignored",
        reason: "unrelated_product",
        productName: rawProductName || "unknown",
        itemCount: items.length,
      })
    );
    return jsonResponse({
      ok: true,
      ignored: true,
      reason: "unrelated_product",
      productName: rawProductName || "unknown",
    });
  }

  const customerName = String(
    customer.name ?? msgData.customerName ?? customerEmail.split("@")[0]
  )
    .trim()
    .slice(0, 80);
  const customerMobile = String(customer.phone ?? customer.mobile ?? "").trim().slice(0, 32);
  const productName = (rawProductName || "SakuRapi Pro Bulanan").slice(0, 120);
  const txId = (refId ? `lynk_${refId}` : `lynk_${messageId}`).slice(0, 120);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ ok: false, error: "Supabase runtime secrets unavailable" }, 500);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  let rpcRes: Response;
  try {
    rpcRes = await fetch(`${supabaseUrl}/rest/v1/rpc/fin_record_mayar_payment`, {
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
      signal: controller.signal,
    });
  } catch {
    return jsonResponse({ ok: false, error: "Payment storage timeout" }, 504);
  } finally {
    clearTimeout(timer);
  }

  const rpcJson = (await rpcRes.json().catch(() => ({}))) as Record<string, unknown>;
  if (!rpcRes.ok || rpcJson?.ok === false) {
    console.error("fin_record_mayar_payment failed:", rpcRes.status);
    return jsonResponse({ ok: false, error: "Failed to persist Lynk.id payment" }, 500);
  }

  return jsonResponse({
    ok: true,
    provider: "lynk.id",
    event: eventName,
    recorded: true,
    alreadyProcessed: Boolean(rpcJson?.alreadyProcessed),
  });
});
