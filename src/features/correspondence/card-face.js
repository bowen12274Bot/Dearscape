// The preview and the inline mail attachment share this drawing surface.
const width = 520, photoHeight = 300, resolution = 2.5;
export const fields = { to: "收件人稱呼", message: "祝福文字", from: "署名" };
export const families = {
  serif: 'Georgia, "Songti TC", PMingLiU, serif',
  kai: '"DFKai-SB", BiauKai, KaiTi, cursive',
  sans: '"Microsoft JhengHei", system-ui, sans-serif',
};
export function defaultLayout() {
  return Object.fromEntries(Object.entries({ to:20, message:26, from:18 }).map(([key,size]) =>
    [key, { size, family:"serif", bold:false, italic:false, position:null }]));
}
const graphemes = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, {granularity:"grapheme"}) : null;
function wrapText(ctx, text, limit) {
  return text.split(/\r\n?|\n/).flatMap(paragraph => {
    const rows = [];
    let row = "";
    const characters = graphemes ? Array.from(graphemes.segment(paragraph), item => item.segment) : Array.from(paragraph);
    for (const segment of characters) {
      if (row && ctx.measureText(row + segment).width > limit) {
        rows.push(row);
        row = "";
      }
      row += segment;
    }
    rows.push(row);
    return rows;
  });
}
export function drawCard(canvas, work, draft, image) {
  const ctx = canvas.getContext("2d");
  const blocks = [];
  let baseline = photoHeight + 18;
  for (const key of Object.keys(fields)) {
    const style = draft.layout[key];
    const font = (style.italic ? "italic " : "") + (style.bold ? "bold " : "") +
      style.size + "px " + families[style.family];
    ctx.font = font;
    const rows = wrapText(ctx, draft[key], width * .88 - 8);
    const w = Math.max(20, ...rows.map(row => ctx.measureText(row).width)) + 8;
    const leading = style.size * 1.35;
    const h = rows.length * leading + 6;
    blocks.push({ key, rows, font, size:style.size, w, h, leading, defaultY:baseline });
    baseline += h + 9;
  }
  const area = Math.max(480,baseline + 12), height = area + (draft.showFooter ? 40 : 0);
  // Very long multiline notes still fit the bitmap limits of mobile browsers.
  const scale = Math.min(resolution, 4096 / height);
  const bitmapWidth = Math.round(width * scale), pixels = Math.ceil(height * scale);
  if (canvas.width !== bitmapWidth || canvas.height !== pixels) {
    canvas.width = bitmapWidth;
    canvas.height = pixels;
  }
  ctx.setTransform(bitmapWidth/width,0,0,pixels/height,0,0);
  const { paper="#fff7ed", ink="#583443", rule="#c4a7ab" } = work.stationery || {};
  ctx.fillStyle = paper;
  ctx.fillRect(0,0,width,height + 1);
  if (image.naturalWidth && image.complete) {
    const k = Math.max(width/image.naturalWidth,photoHeight/image.naturalHeight);
    const sw = width/k, sh = photoHeight/k;
    ctx.drawImage(image,(image.naturalWidth-sw)/2,(image.naturalHeight-sh)/2,sw,sh,0,0,width,photoHeight);
  }
  ctx.fillStyle = ink;
  ctx.textBaseline = "middle";
  for (const block of blocks) {
    const {key, rows, font, w, h, leading, defaultY} = block;
    const position = draft.layout[key].position;
    block.x = position ? position.x * (width-w) : key === "from" ? width*.94-w : width*.06;
    block.y = position ? position.y * (area-h) : defaultY + (key === "from" ? area-baseline-12 : 0);
    ctx.font = font;
    rows.forEach((row,i) => ctx.fillText(row,block.x+4,block.y+3+(i+.5)*leading));
  }
  if (draft.showFooter) {
    ctx.fillStyle = rule;
    ctx.fillRect(width*.07,area,width*.86,1);
    ctx.fillStyle = ink;
    ctx.font = "italic 19px Georgia, serif";
    ctx.fillText("Dearscape",width*.07,area+20);
    ctx.font = "italic 12px Georgia, serif";
    const number = "Correspondence Nº " + work.num;
    ctx.fillText(number,width*.93-ctx.measureText(number).width,area+20);
  }
  return {width, height, area, photoHeight, blocks};
}
