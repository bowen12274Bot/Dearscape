export class DeliveryUnknown extends Error {
  constructor() {
    super("寄送結果不明。請先到自己的 Gmail「寄件備份」核對，再決定是否另寄一封。");
  }
}

export async function submitGmail(raw, { token, expiresAt }, request = fetch) {
  if (!token || !(expiresAt > Date.now())) throw Error("Google 授權已過期，請重新授權。");
  let response;
  try {
    response = await request("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }), redirect: "error", credentials: "omit",
      signal: AbortSignal.timeout(90000),
    });
  } catch { throw new DeliveryUnknown(); }
  const data = await response.json().catch(() => null);
  if (response.ok && data?.id) return;
  if (response.ok || response.status >= 500 || response.status === 408) throw new DeliveryUnknown();
  const reasons = data?.error?.errors?.map(e => e.reason) ?? [];
  if (response.status === 429 || reasons.some(value => /quota|limit/i.test(value)))
    throw Error("Gmail 寄送配額或速率已達上限，請稍後再確認寄送。");
  if (response.status === 401) throw Error("Google 授權已失效，請重新授權。");
  if (response.status === 403) throw Error("Gmail 拒絕寄送。請確認 API 已啟用、帳號政策及寄送權限。");
  if (response.status === 400) throw Error("Gmail 拒絕郵件格式或收件地址，請返回檢查。");
  throw Error("Gmail 拒絕寄送（HTTP " + response.status + "）。");
}
