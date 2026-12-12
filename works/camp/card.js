const serif = '"PMingLiU","Songti TC","Noto Serif CJK TC",serif';
function rows(ctx, text, width) {
  const lines = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const ch of paragraph) {
      if (line && ctx.measureText(line + ch).width > width) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
    lines.push(line);
  }
  return lines;
}
function fit(ctx, text, width, maxHeight, size) {
  // Newline runs may fill an entire card with blank rows. Preserve paragraph breaks
  // where they fit, then let typographic spacing carry the remaining breaks.
  let source = text;
  for (let i = 0; i < 2; i++) {
    for (let px = size; px >= size * 0.53; px -= 0.5) {
      ctx.font = px + "px " + serif;
      const lines = rows(ctx, source, width),
        leading = px * 1.39;
      if (lines.length * leading <= maxHeight)
        return { lines, leading, font: ctx.font };
    }
    source = source.replace(/\s*\n\s*/g, " ");
  }
  ctx.font = size * 0.49 + "px " + serif;
  return {
    lines: rows(ctx, source, width),
    leading: size * 0.62,
    font: ctx.font,
  };
}
export async function fontReady() {
  if (document.fonts) {
    await document.fonts.load("20px " + serif, "山間夜信・晴天");
    await document.fonts.ready;
  }
}
export function composeCard(picture, w, h, settings) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d"),
    edge = w * 0.032,
    photoH = Math.round(h * 0.625);
  c.fillStyle = "#f6efdf";
  c.fillRect(0, 0, w, h);
  c.drawImage(picture, 0, 0, w, photoH);
  const wash = c.createLinearGradient(0, photoH * 0.76, 0, photoH);
  wash.addColorStop(0, "#22294300");
  wash.addColorStop(1, "#222943a8");
  c.fillStyle = wash;
  c.fillRect(0, photoH * 0.76, w, photoH * 0.24);
  c.strokeStyle = "#be9968";
  c.lineWidth = Math.max(1, w * 0.0009);
  c.beginPath();
  c.moveTo(edge, photoH + 0.012 * h);
  c.lineTo(w - edge, photoH + 0.012 * h);
  c.stroke();
  c.fillStyle = "#fff0cd";
  c.font = "italic " + w * 0.031 + "px Georgia,serif";
  c.fillText("Under the Stars", edge, photoH - 0.024 * h);
  c.fillStyle = "#d9c9b4";
  c.textAlign = "right";
  c.font = w * 0.012 + "px Georgia,serif";
  c.fillText("DEARSCAPE   /   Nº 06", w - edge, photoH - 0.024 * h);
  c.textAlign = "left";
  function draw(text, y, height, size, color, align = "left") {
    const block = fit(c, text, w - edge * 2, height, size);
    c.font = block.font;
    c.fillStyle = color;
    c.textAlign = align;
    block.lines.forEach((line, i) =>
      c.fillText(
        line,
        align === "right" ? w - edge : edge,
        y + (i + 0.82) * block.leading,
      ),
    );
  }
  draw(settings.recipientName, h * 0.653, h * 0.065, w * 0.022, "#98593d");
  draw(settings.message, h * 0.73, h * 0.157, w * 0.026, "#363847");
  draw(settings.senderName, h * 0.906, h * 0.065, w * 0.02, "#496d63", "right");
  return canvas;
}
