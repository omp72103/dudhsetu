// Phone fitting for data tables: every `.tbl` with a header row gets each cell labelled with its
// column name (data-label). On narrow screens CSS then shows wide tables as stacked cards, so no
// amount or column is ever cut off at the screen edge. Runs automatically for every page.
function label(table) {
  if (table.classList.contains('grid-tbl')) return;
  const head = table.tHead && table.tHead.rows[table.tHead.rows.length - 1];
  const names = [];
  if (head) [...head.cells].forEach((th) => { const n = th.innerText.trim(); for (let i = 0; i < (th.colSpan || 1); i++) names.push(i ? '' : n); });
  const bodyRow = table.tBodies[0] && table.tBodies[0].rows[0];
  const cols = names.length || (bodyRow ? bodyRow.cells.length : 0);
  table.classList.toggle('stackable', cols >= 4);
  table.classList.toggle('nolabel', !head);
  [...table.tBodies, table.tFoot].filter(Boolean).forEach((sec) => [...sec.rows].forEach((tr) => {
    let c = 0;
    [...tr.cells].forEach((td) => {
      const n = names[c] || ''; if (td.getAttribute('data-label') !== n) td.setAttribute('data-label', n);
      td.classList.toggle('wide', (td.colSpan || 1) > 1 || !!td.querySelector('button, .btn, input, select'));
      c += td.colSpan || 1;
    });
  }));
}
let queued = false;
const run = () => { queued = false; document.querySelectorAll('table.tbl').forEach(label); };
export function startTableFit() {
  run();
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}
