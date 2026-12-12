export const GMAIL_SEND = "https://www.googleapis.com/auth/gmail.send";
let loading;

export function loadGoogleIdentity() {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    function finish() {
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      if (window.google?.accounts?.oauth2) resolve(window.google.accounts.oauth2);
      else {
        script.remove();
        loading = undefined;
        reject(Error("Google 授權元件載入失敗。請檢查網路或瀏覽器設定，再重新準備。"));
      }
    }
    const timeout = setTimeout(finish, 15000);
    script.async = true;
    script.onload = script.onerror = finish;
    script.src = "https://accounts.google.com/gsi/client";
    document.head.append(script);
  });
  return loading;
}

export function googleAuthorization(api, clientId) {
  if (!clientId?.trim().endsWith(".apps.googleusercontent.com"))
    throw Error("請設定 Web 應用程式的 Google OAuth Client ID。");
  // Create one client per click. A delayed callback belongs only to that click.
  return () => new Promise((resolve, reject) => {
    const client = api.initTokenClient({
      client_id: clientId.trim(), scope: GMAIL_SEND, include_granted_scopes: false,
      callback(response) {
        if (response.error === "access_denied")
          return reject(new DOMException("Google 授權已取消或遭拒絕。", "AbortError"));
        if (response.error || !response.access_token)
          return reject(Error("Google 授權失敗，請確認測試帳號及來源設定。"));
        if (!api.hasGrantedAllScopes(response, GMAIL_SEND))
          return reject(Error("需要取得 Gmail 寄送權限才能送出。"));
        const ttl = Number(response.expires_in);
        if (!Number.isFinite(ttl) || ttl <= 0) return reject(Error("Google 授權已過期，請重新授權。"));
        resolve({ token: response.access_token, expiresAt: Date.now() + ttl * 1000 });
      },
      error_callback(error) {
        if (error.type === "popup_closed")
          reject(new DOMException("已關閉 Google 授權視窗。", "AbortError"));
        else reject(Error(error.type === "popup_failed_to_open" ?
          "請允許本站開啟 Google 授權視窗，再重新確認寄送。" : "無法完成 Google 授權。"));
      },
    });
    client.requestAccessToken({ prompt: "select_account" });
  });
}
