import { groups } from "../../../works/catalog.js";
import { start } from "../../../src/app/start.js";
import sample from "./work.js";

start(groups.map((group, i) => i === 1 ? { ...group, items: [sample] } : group));
