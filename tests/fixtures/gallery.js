import { groups, featured } from '../../works/catalog.js';
import { start } from '../../src/app/start.js';
import { testWorks } from './works.js';

const count = Number(new URLSearchParams(location.search).get('galleryTest'));
const items = testWorks([1,2,3,5,10].includes(count) ? count : 5, featured);
start([{ label: '測試長廊 · ' + items.length + ' 件', en: 'Study', items }, ...groups.slice(1)]);
