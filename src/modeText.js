// Dairy-society mode reuses the sangh screens. This pass swaps society wording for member wording in
// on-screen text only (never data, inputs, or anything inside [data-keep]). It edits text-node values in
// place, which React tolerates, and re-runs whenever the screen changes.
import { getMode } from './store.js';

const MAP = [
  ['संस्था सचिव', 'सभासद'], ['Society secretary', 'Member'], ['संघ प्रशासन', 'डेअरी प्रशासन'], ['Sangh admin', 'Dairy admin'],
  ['मार्ग पर्यवेक्षक', 'संकलन कर्मचारी'], ['Route supervisor', 'Collection staff'], ['दूध स्वीकृती', 'दूध संकलन'], ['Milk receipt', 'Milk collection'],
  ['संस्थांकडून', 'सभासदांकडून'], ['संस्थांच्या', 'सभासदांच्या'], ['संस्थांचे', 'सभासदांचे'], ['संस्थांची', 'सभासदांची'], ['संस्थांना', 'सभासदांना'],
  ['संस्थेच्या', 'सभासदाच्या'], ['संस्थेचे', 'सभासदाचे'], ['संस्थेची', 'सभासदाची'], ['संस्थेचा', 'सभासदाचा'], ['संस्थेला', 'सभासदाला'],
  ['संस्थां', 'सभासदां'], ['संस्थे', 'सभासदा'], ['संस्था', 'सभासद'],
  ['Societies', 'Members'], ['societies', 'members'], ['Society', 'Member'], ['society', 'member'],
];
const TEST = /संस्था|संस्थे|संस्थां|ociet|संघ प्रशासन|Sangh admin|मार्ग पर्यवेक्षक|Route supervisor|दूध स्वीकृती|Milk receipt/;
const SKIP = 'input,textarea,select,script,style,[data-keep]';

function fix(node) {
  const v = node.nodeValue; if (!v || !TEST.test(v)) return;
  const p = node.parentElement; if (!p || p.closest(SKIP)) return;
  let out = v; for (const [a, b] of MAP) if (out.includes(a)) out = out.split(a).join(b);
  if (out !== v) node.nodeValue = out;
}
function walk(root) {
  if (root.nodeType === 3) return fix(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) fix(n);
  if (root.querySelectorAll) root.querySelectorAll('[placeholder],[title],[aria-label]').forEach((el) => ['placeholder', 'title', 'aria-label'].forEach((a) => {
    const v = el.getAttribute(a); if (v && TEST.test(v) && !el.closest('[data-keep]')) { let o = v; for (const [x, y] of MAP) o = o.split(x).join(y); if (o !== v) el.setAttribute(a, o); }
  }));
}
export function startModeText() {
  const scope = () => document.querySelectorAll('.app, .login, .modal-bg, .toast');
  let queued = false;
  const run = () => { queued = false; if (getMode() !== 'society') return; scope().forEach(walk); };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  run();
}
