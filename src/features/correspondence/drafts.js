import { defaultLayout } from "./card-face.js";
import { greeting } from "./recipient-link.js";

const drafts = new Map();

export function draft(work) {
  if (!drafts.has(work.id)) {
    drafts.set(work.id, {
      ...greeting(work),
      email: "",
      subject: "Dearscape｜" + work.title,
      layout: defaultLayout(),
      showFooter: true,
    });
  }
  return drafts.get(work.id);
}
