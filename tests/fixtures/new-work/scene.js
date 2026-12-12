// Deterministic medium for the registration test.
export function prepareScene(host, work, { signal, onEnded }) {
  signal.throwIfAborted();
  const image = new Image();
  image.src = work.art;
  image.dataset.fixture = work.key;
  host.append(image);
  const dispose = () => image.remove();
  signal.addEventListener("abort", dispose, { once: true });
  return { start: () => onEnded?.(), hasEnding: true, dispose };
}
export function mountScene(host, work) {
  const controller = new AbortController();
  prepareScene(host, work, { signal: controller.signal }).start();
  return () => controller.abort();
}
