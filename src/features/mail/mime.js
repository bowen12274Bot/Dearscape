const utf8 = new TextEncoder();
const newline = "\r\n";
const maxImageBytes = 12 * 1024 * 1024;
const extensions = new Map([["image/png", "png"], ["image/jpeg", "jpg"]]);

// A single ASCII mailbox. Display names, recipient lists and quoted local parts
// are intentionally outside the editor's single-address input contract.
export function validateEnvelope(email, subject) {
  const atom = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+$/;
  const domainLabel = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
  if (typeof email !== "string" || /[\s\x00-\x1f\x7f]/u.test(email))
    throw Error("請輸入單一有效的收件地址。");
  const [local, domain, extra] = email.split("@");
  if (extra !== undefined || !domain || email.length > 254 || local.length > 64 ||
      !local.split(".").every(part => atom.test(part)) || !domain.includes(".") ||
      !domain.split(".").every(part => domainLabel.test(part)))
    throw Error("請輸入單一有效的收件地址。");
  if (typeof subject !== "string" || !subject.trim() || subject.length > 256 ||
      /[\x00-\x1f\x7f-\x9f\u2028\u2029]/u.test(subject))
    throw Error("主旨須為單行文字，最多 256 字元。");
}

function base64(bytes) {
  // Multiple of three so that only the final chunk may contain padding.
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 24576)
    chunks.push(btoa(String.fromCharCode(...bytes.subarray(offset, offset + 24576))));
  return chunks.join("");
}

function encodedSubject(text) {
  const words = [];
  let chunk = "", size = 0;
  for (const ch of text) {
    const length = utf8.encode(ch).length;
    if (size + length > 42) {
      words.push(chunk);
      chunk = "";
      size = 0;
    }
    chunk += ch;
    size += length;
  }
  words.push(chunk);
  return words.map(word => "=?UTF-8?B?" + base64(utf8.encode(word)) + "?=").join(newline + " ");
}

function body(bytes) {
  return base64(bytes).replace(/.{76}(?=.)/g, "$&\r\n");
}

function textPart(type, value) {
  return ["Content-Type: text/" + type + "; charset=UTF-8",
    "Content-Transfer-Encoding: base64", "",
    body(utf8.encode(value.replace(/\r\n?|\n/g, newline)))];
}

export async function encodeMessage({ email, subject, plain, html, image, cid }) {
  validateEnvelope(email, subject);
  if (!/^[\w-]+@dearscape\.invalid$/.test(cid) || !html.includes("cid:" + cid) || !plain.trim())
    throw Error("賀卡內文或內嵌圖片標記不完整。");
  if (!(image instanceof Blob) || !extensions.has(image.type) ||
      image.size === 0 || image.size > maxImageBytes)
    throw Error("賀卡圖片須為 PNG 或 JPEG，大小上限為 12 MiB。");
  const id = crypto.randomUUID();
  const alt = "alt_" + id, related = "rel_" + id;
  const lines = [
    "Date: " + new Date().toUTCString().replace("GMT", "+0000"),
    "Message-ID: <" + id + "@dearscape.invalid>",
    "To: " + email, "Subject: " + encodedSubject(subject), "MIME-Version: 1.0",
    'Content-Type: multipart/alternative; boundary="' + alt + '"', "",
    "--" + alt, ...textPart("plain", plain), "--" + alt,
    'Content-Type: multipart/related; type="text/html"; boundary="' + related + '"', "",
    "--" + related, ...textPart("html", html), "--" + related,
    "Content-Type: " + image.type, "Content-Transfer-Encoding: base64",
    "Content-ID: <" + cid + ">", 'Content-Disposition: inline; filename="card.' + extensions.get(image.type) + '"', "",
    body(new Uint8Array(await image.arrayBuffer())), "--" + related + "--", "--" + alt + "--", "",
  ];
  return base64(utf8.encode(lines.join(newline))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
