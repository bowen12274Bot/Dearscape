// A prepared film owns its renderer and stays at time zero until start().
// Keep the host laid out while backstage so cameras use the real viewport.
export class FilmSlot {
  constructor(work, parent) {
    this.work = work;
    this.controller = new AbortController();
    this.state = "preparing";
    this.timeout = setTimeout(() => this.fail(), 45000);
    this.host = document.createElement("div");
    this.host.className = "film-slot";
    this.host.dataset.work = work.key;
    this.host.setAttribute("aria-hidden", "true");
    parent.append(this.host);
  }

  async prepare() {
    const { signal } = this.controller;
    if (signal.aborted) return;
    try {
      const mod = await this.work.loadScene();
      signal.throwIfAborted();
      const scene = await mod.prepareScene(this.host, this.work, {
        signal,
        onUnavailable: () => this.fail(),
        onShotChange: name => {
          this.shot = name;
          this.onShot?.(name);
        },
        onEnded: () => this.onEnded?.(),
      });
      if (signal.aborted) { scene.dispose(); return; }
      clearTimeout(this.timeout);
      this.scene = scene;
      this.state = "ready";
      this.onChange?.();
    } catch {
      if (!signal.aborted) this.fail();
    }
  }

  fail() {
    if (this.controller.signal.aborted) return;
    const notify = this.onChange;
    this.dispose();
    this.state = "failed";
    notify?.();
  }

  dispose() {
    clearTimeout(this.timeout);
    this.onChange = this.onEnded = this.onShot = null;
    this.controller.abort();
    this.scene?.dispose();
    this.host.remove();
  }
}
