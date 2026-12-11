# 本機保存

只在需求要求保存時使用。`assets/useLocalRecords.ts` 是可選的小型 helper，回傳資料、更新方法與保存錯誤；不是必加的功能。

```tsx
type Task = { id: string; title: string; done: boolean };
function isTask(value: unknown): value is Task {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string' && typeof item.title === 'string' && typeof item.done === 'boolean';
}
const [tasks, updateTasks, storageError] = useLocalRecords<Task>('my-project:tasks:v1', [], isTask);
// updateTasks(previous => [...previous, newTask]);
// 若 storageError 不為 null，於頁面提示；不可仍聲稱已保存。
```

每種資料使用專案特定 key 與版本。helper 會解析與驗證既有資料；壞資料保留在 storage、不自動覆寫，畫面改用初始資料並提示。若需修復，先保留可匯出的原資料，再依版本遷移；重設入口只處理本專案的 key，清楚說明影響。不可使用 `localStorage.clear()`；會影響同 origin 其他資料。

本機保存不會跨裝置同步，不是後端。使用者看見的說明依需求簡單寫「資料保存在此瀏覽器」。瀏覽器政策或空間不足時，允許當次在記憶體繼續操作並明確提示未保存。
