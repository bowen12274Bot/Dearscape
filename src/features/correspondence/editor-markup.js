import { esc, icon } from "../../app/markup.js";
import { fields } from "./card-face.js";
import "./writing-desk.css";

export function cardFace(work, data, editable) {
  const source = data.image || work.art;
  return `<article class="letter card-face" aria-label="${esc(work.title)}明信片"><div class="print-surface">
    <canvas role="img" aria-label="${esc([data.to,data.message,data.from].join(" "))}"></canvas>
    <button type="button" class="still photo-target" aria-label="更換卡面圖片" aria-haspopup="dialog" ${editable?"":"disabled"}>
      <img src="${esc(source)}" alt=""><span>更換圖片</span></button>
    ${Object.entries(fields).map(([key,label]) => `<button type="button" class="type-target" data-key="${key}" aria-label="排版：${label}" ${editable?"":"disabled"}></button>`).join("")}
    </div></article>`;
}

export function editorMarkup(w,d,returnHash,style) {
  const textInput = (key, title, options) => `<label>${title}<input name="${key}" value="${esc(d[key])}" ${options}></label>`;
  const choices = [[w.art,"作品原畫"],[w.firstFrame?.wide,"動畫第一鏡"]].filter(([src])=>src);
  return `<main class="desk editing-desk writing-desk" ${style}><div class="workspace">
    <section class="paper-wrap" aria-label="賀卡預覽">${cardFace(w,d,true)}
    <div class="tool-space"><p data-hint>點圖片可更換卡面，點文字可拖曳與排版。</p>
    <div class="type-tools" hidden><strong data-selection></strong>
      <label>字型<select data-type="family"><option value="serif">明體</option><option value="kai">楷體</option><option value="sans">黑體</option></select></label>
      <label>字級<select data-type="size">${Array.from({length:12},(_,i)=>`<option>${14+i*2}</option>`).join("")}</select></label>
      <button type="button" data-type="bold" aria-label="粗體" aria-pressed="false"><b>B</b></button>
      <button type="button" data-type="italic" aria-label="斜體" aria-pressed="false"><i>I</i></button>
      <button type="button" data-done>完成</button>
    </div></div></section>
    <section class="notes"><div data-card-step><p class="english" lang="en">${esc(w.en)}</p><h1 tabindex="-1">${esc(w.title)}</h1>
      <form id="edit-form">
        ${textInput("to",fields.to,'required maxlength="40"')}
        <label>祝福文字<textarea name="message" rows="3" required maxlength="180">${esc(d.message)}</textarea></label>
        ${textInput("from",fields.from,'required maxlength="40"')}
        <label class="footer-option"><input name="showFooter" type="checkbox" ${d.showFooter?"checked":""}>顯示底部落款</label>
        <div class="editor-actions"><button class="primary" type="submit">卡片完成，寫信件 ${icon("right",16)}</button>
        <a class="quiet" href="${esc(returnHash)}">返回選卡</a></div>
      </form></div>
      <div data-mail-step hidden><p class="english" lang="en">Correspondence Nº ${esc(w.num)}</p><h1 tabindex="-1">寄出這張賀卡</h1>
      <form id="envelope-form">
        ${textInput("email","收件者 Email",'type="email" required maxlength="254" placeholder="name@example.com"')}
        ${textInput("subject","郵件主旨",'required maxlength="256"')}
        <div class="mail-authorization">
          <button type="button" data-authorize aria-describedby="mail-status" hidden>授權 Gmail 寄件帳號</button>
          <p id="mail-status" data-mail-status role="status"></p>
        </div>
        <small>僅授權寄信，確認後才會寄出。<a href="./privacy.html" target="_blank" rel="noopener noreferrer">隱私權政策</a></small>
        <div class="editor-actions"><button type="button" class="quiet" data-card-back>← 返回改卡片</button>
        <button class="primary" type="submit">檢查寄送內容</button></div>
      </form></div>
    </section></div>
    <dialog class="art-picker" aria-labelledby="choose-art">
      <div class="art-heading"><p lang="en">${esc(w.en)}</p><h2 id="choose-art">選擇卡面</h2>
        <button type="button" data-close-picker aria-label="取消換圖" autofocus><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="m3 3 10 10M13 3 3 13"/></svg></button></div>
      <div class="art-choices">${choices.map(([src,label])=>`<button type="button" data-art="${esc(src)}"><img src="${esc(src)}" alt=""><span>${label}</span></button>`).join("")}</div>
      <label class="art-upload">${icon("picture",17)} 選用自己的圖片<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif"></label>
      <p role="status"></p>
    </dialog></main>`;
}
