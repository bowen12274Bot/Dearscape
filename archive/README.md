# 還原可執行原型

- Git 標籤 `phase-0.2-baseline` 保存本次重構前的完整專案，包含上下捲動修正、原版 Three.js、字型試映、靜態郵件、測試與參考素材。重構後的主工作區可繼續使用。
- [before-phase-0.2.zip](before-phase-0.2.zip) 是再早一版的原始封存，解壓後入口在 `phase-0/index.html`。

在專案根目錄建立獨立比較工作區：

```sh
git worktree add --detach ../Dearscape-phase-0.2 phase-0.2-baseline
python -m http.server 4178 --bind 127.0.0.1 --directory ../Dearscape-phase-0.2/prototypes/phase-0
```

[原型](http://127.0.0.1:4178/) · [字型試映](http://127.0.0.1:4178/review/type/) · [摺景對照](http://127.0.0.1:4178/review/fold.html)
