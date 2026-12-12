export function greeting(work) {
  return { to: "親愛的你", from: "遠方的朋友", message: work.wish };
}

export function recipientUrl(work, { to, from, message }) {
  return `#view/${work.id}?${new URLSearchParams({ to, from, message })}`;
}

export function readGreeting(work, query) {
  const data = greeting(work);
  for (const key of Object.keys(data)) {
    data[key] = (query.get(key) ?? data[key]).slice(0, key === "message" ? 180 : 40);
  }
  return data;
}
