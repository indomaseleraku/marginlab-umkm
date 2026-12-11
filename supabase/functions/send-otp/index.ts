import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_ORIGINS = new Set([
  "https://sakurapi.kimyekaardiansyah.my.id",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://sakurapi.kimyekaardiansyah.my.id";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
  };
}

function extractClientIp(req: Request): string {
  const cfIp = (req.headers.get("cf-connecting-ip") || "").trim();
  if (cfIp) return cfIp.slice(0, 64);
  const xff = (req.headers.get("x-forwarded-for") || "").split(",")[0]?.trim() || "";
  return xff.slice(0, 64);
}

function buildOtpHtml(code: string, purpose: string, expiresMinutes: number): string {
  const actionLabel = purpose === "claim"
    ? "aktivasi lisensi Cloud Pro Lynk.id"
    : "pendaftaran akun Cloud SakuRapi";
  return `<!DOCTYPE html>
<html lang="id">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:24px;background:#f4f7f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
    <div style="font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#059669;margin-bottom:8px;">
      SakuRapi Cloud OS
    </div>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">
      Kode Verifikasi Email Anda
    </h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#475569;">
      Gunakan kode 6 digit di bawah ini untuk menyelesaikan ${actionLabel}. Kode ini berlaku selama <strong>${expiresMinutes} menit</strong> dan hanya dapat digunakan satu kali.
    </p>
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:20px;text-align:center;margin:0 0 20px;">
      <span style="font-family:'JetBrains Mono',Consolas,monospace;font-size:34px;font-weight:800;letter-spacing:0.22em;color:#065f46;">
        ${code}
      </span>
    </div>
    <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#64748b;">
      Jangan pernah membagikan kode ini kepada siapa pun. Tim SakuRapi tidak pernah meminta kode OTP Anda.
    </p>
    <p style="margin:0;font-size:12px;color:#94a3b8;">
      Jika Anda tidak meminta verifikasi ini, abaikan saja email ini.
    </p>
  </div>
</body>
</html>`;
}

Deno.serve(async (req: Request): Promise<Response> => {
  const headers = corsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
      status: 405,
      headers,
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "Format payload JSON tidak valid." }), {
      status: 400,
      headers,
    });
  }

  const email = String(body?.email ?? "").trim().toLowerCase();
  const rawPurpose = String(body?.purpose ?? "claim").trim().toLowerCase();
  const purpose = rawPurpose === "register" ? "register" : "claim";

  if (!email || !email.includes("@") || email.length > 254) {
    return new Response(JSON.stringify({ ok: false, error: "Masukkan alamat email yang valid." }), {
      status: 400,
      headers,
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const resendApiKey = Deno.env.get("RESEND_API_KEY") || "";
  const fromEmail = Deno.env.get("OTP_FROM_EMAIL") || "SakuRapi ID <noreply@sakurapi.kimyekaardiansyah.my.id>";

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey) {
    return new Response(JSON.stringify({ ok: false, error: "Layanan email OTP belum siap di server." }), {
      status: 500,
      headers,
    });
  }

  const clientIp = extractClientIp(req);

  const fetchWithTimeout = async (url: string, init: RequestInit, ms = 12000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  let prepRes: Response;
  try {
    prepRes = await fetchWithTimeout(`${supabaseUrl}/rest/v1/rpc/fin_prepare_email_otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        p_email: email,
        p_purpose: purpose,
        p_ip: clientIp,
      }),
    });
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "Server verifikasi sedang sibuk. Silakan coba lagi sebentar." }),
      { status: 504, headers },
    );
  }

  const prep = await prepRes.json().catch(() => ({}));
  if (!prepRes.ok || prep?.ok === false) {
    const status = prep?.cooldown || prep?.rateLimited ? 429 : 400;
    return new Response(
      JSON.stringify({
        ok: false,
        cooldown: Boolean(prep?.cooldown),
        rateLimited: Boolean(prep?.rateLimited),
        retryAfterSec: prep?.retryAfterSec ?? undefined,
        error: prep?.error || "Gagal menyiapkan kode OTP.",
      }),
      { status, headers },
    );
  }

  const genericMessage = purpose === "claim"
    ? "Jika email ini memiliki pembayaran lunas yang belum diklaim, kode OTP 6 digit telah dikirim. Cek Inbox atau folder Spam. (Jika akun sudah pernah dibuat sebelumnya, langsung masukkan kata sandi tanpa OTP.)"
    : "Jika email ini belum terdaftar, kode OTP 6 digit telah dikirim. Cek Inbox atau folder Spam dalam 1 menit.";

  if (!prep?.shouldSend || !prep?.otpCode) {
    return new Response(JSON.stringify({ ok: true, expiresMinutes: 10, message: genericMessage }), {
      status: 200,
      headers,
    });
  }

  const otpCode = String(prep.otpCode);
  const expiresMinutes = Number(prep.expiresMinutes || 10);

  let resendRes: Response;
  try {
    resendRes = await fetchWithTimeout("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "Kode Verifikasi Akun SakuRapi Cloud OS",
        html: buildOtpHtml(otpCode, purpose, expiresMinutes),
        text: `Kode OTP SakuRapi Anda: ${otpCode}\nBerlaku ${expiresMinutes} menit dan hanya untuk satu kali pakai. Jangan bagikan kode ini kepada siapa pun.`,
      }),
    });
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "Koneksi ke server email melebihi batas waktu. Coba lagi sebentar." }),
      { status: 504, headers },
    );
  }

  if (!resendRes.ok) {
    console.error("Resend API error status:", resendRes.status);
    return new Response(
      JSON.stringify({
        ok: false,
        error: "Gagal mengirim email OTP melalui server email. Silakan coba lagi sebentar.",
      }),
      { status: 502, headers },
    );
  }

  return new Response(
    JSON.stringify({
      ok: true,
      expiresMinutes,
      message: genericMessage,
    }),
    { status: 200, headers },
  );
});
