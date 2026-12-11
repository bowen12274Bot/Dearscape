type Datum = { id: string; label: string; value: number };
type Props = { title: string; data: Datum[]; formatValue?: (value: number) => string; color?: string };

export function CategoryBars({ title, data, formatValue = String, color = 'currentColor' }: Props) {
  if (data.some(item => !Number.isFinite(item.value) || item.value < 0)) {
    return <section aria-label={title}><p role="status">圖表資料需為有效的非負數。</p></section>;
  }
  const maximum = Math.max(0, ...data.map(item => item.value));
  return <section aria-label={title}>
    <h2>{title}</h2>
    {data.length === 0 ? <p>目前沒有資料。</p> : <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
      {data.map(item => <li key={item.id} style={{ marginBlock: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', overflowWrap: 'anywhere' }}>
          <span>{item.label}</span><span>{formatValue(item.value)}</span>
        </div>
        <div aria-hidden="true" style={{ height: '.65rem', background: 'color-mix(in srgb, currentColor 10%, transparent)', borderRadius: '.3rem', marginTop: '.4rem' }}>
          <div style={{ width: `${maximum === 0 ? 0 : item.value / maximum * 100}%`, height: '100%', background: color, borderRadius: 'inherit' }} />
        </div>
      </li>)}
    </ul>}
  </section>;
}
