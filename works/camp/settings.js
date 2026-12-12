export const defaults = Object.freeze({
  recipientName: "親愛的你",
  senderName: "遠方的朋友",
  message: "山裡的星星很亮，想分一點安靜給你。",
});
export function settingsFrom(input = {}) {
  if (input instanceof FormData || input instanceof URLSearchParams)
    input = Object.fromEntries(input);
  const get = (name, alias, max) =>
    Array.from(
      String(input[name] ?? input[alias] ?? defaults[name]).replace(
        /\r\n?/g,
        "\n",
      ),
    )
      .slice(0, max)
      .join("");
  return {
    recipientName: get("recipientName", "to", 40),
    message: get("message", "message", 180),
    senderName: get("senderName", "from", 40),
  };
}
export function shareHash(input) {
  const s = settingsFrom(input);
  return (
    "#view/6?" +
    new URLSearchParams({
      to: s.recipientName,
      message: s.message,
      from: s.senderName,
    })
  );
}
export function readHash(hash) {
  return settingsFrom(
    Object.fromEntries(new URLSearchParams(hash.split("?")[1] || "")),
  );
}
