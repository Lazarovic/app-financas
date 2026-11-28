const $ = (id) => document.getElementById(id);
const fmt = (v) => new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(v);
const PALETTE = ['#2563eb', '#7c3aed', '#db2777', '#ea580c', '#65a30d', '#0891b2', '#475569', '#ca8a04'];

let allTransactions = [];

async function api(path, opts) {
  const res = await fetch(path, opts);
  if (!res.ok && res.status !== 204) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Erro ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

function showStatus(msg, isError) {
  const el = $('status-msg');
  el.textContent = msg;
  el.classList.toggle('error', !!isError);
  el.classList.remove('hidden');
  clearTimeout(showStatus._t);
  showStatus._t = setTimeout(() => el.classList.add('hidden'), 3500);
}

async function refresh() {
  const [txs, summary] = await Promise.all([
    api('/api/transactions'),
    api('/api/summary')
  ]);
  allTransactions = txs;
  renderSummary(summary);
  renderCategories(summary.byCategory);
  renderChart(summary.monthly);
  renderTransactions(txs);
  const cats = [...new Set(txs.map(t => t.category))];
  $('category-list').innerHTML = cats.map(c => `<option value="${c}">`).join('');
}

function renderSummary(summary) {
  const { income, expenses, balance } = summary.totals;
  $('total-income').textContent = fmt(income);
  $('total-expenses').textContent = fmt(expenses);
  $('total-balance').textContent = fmt(balance);
  $('total-balance').style.color = balance < 0 ? 'var(--expense)' : 'var(--text)';
}

function renderTransactions(txs) {
  const filter = $('filter-month').value;
  const visible = filter ? txs.filter(t => t.date.startsWith(filter)) : txs;
  $('empty-msg').classList.toggle('hidden', visible.length > 0);
  $('tx-table').innerHTML = visible.map(t => `
    <tr>
      <td>${t.date}</td>
      <td>${t.type === 'income' ? 'Receita' : 'Despesa'}</td>
      <td>${t.category}</td>
      <td>${t.description || ''}</td>
      <td class="right ${t.type === 'income' ? 'income-val' : 'expense-val'}">${t.type === 'income' ? '+' : '−'}${fmt(t.amount)}</td>
      <td class="right"><button class="delete-btn" data-id="${t.id}" title="Apagar">✕</button></td>
    </tr>`).join('');
}

function barChart(canvas, rows) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!rows.length) {
    ctx.fillStyle = '#7b8794';
    ctx.font = '14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Sem dados', canvas.width / 2, canvas.height / 2);
    return;
  }
  const max = Math.max(...rows.flatMap(r => r.values), 1);
  const pad = 28, bw = 16, groupW = (canvas.width - pad * 2) / rows.length;
  rows.forEach((r, i) => {
    const x0 = pad + i * groupW;
    r.values.forEach((v, j) => {
      const h = (v / max) * (canvas.height - 70);
      ctx.fillStyle = j === 0 ? '#15803d' : '#b91c1c';
      ctx.fillRect(x0 + j * (bw + 4), canvas.height - 40 - h, bw, h);
    });
    ctx.fillStyle = '#7b8794';
    ctx.font = '11px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(r.label, x0 + groupW / 2, canvas.height - 18);
  });
}

function renderChart(monthly) {
  const last = monthly.slice(-6);
  barChart($('chart-monthly'), last.map(m => ({ label: m.month, values: [m.income, m.expenses] })));
}

function donutChart(canvas, items) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const total = items.reduce((s, i) => s + i.value, 0);
  if (!total) {
    ctx.fillStyle = '#7b8794';
    ctx.font = '14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Sem despesas', canvas.width / 2, canvas.height / 2);
    return;
  }
  const cx = canvas.height / 2, cy = canvas.height / 2, r = cy - 14;
  let angle = -Math.PI / 2;
  items.forEach((item, i) => {
    const slice = (item.value / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angle, angle + slice);
    ctx.closePath();
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    ctx.fill();
    angle += slice;
  });
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2933';
  ctx.font = 'bold 15px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(fmt(total), cx, cy + 5);

  const legendX = canvas.height + 10;
  ctx.textAlign = 'left';
  ctx.font = '12px system-ui';
  items.slice(0, 8).forEach((item, i) => {
    const y = 20 + i * 22;
    if (y > canvas.height) return;
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    ctx.fillRect(legendX, y - 9, 12, 12);
    ctx.fillStyle = '#1f2933';
    ctx.fillText(`${item.label} (${Math.round(item.value / total * 100)}%)`, legendX + 18, y + 1);
  });
}

function renderCategories(byCategory) {
  const expenses = byCategory.filter(c => c.type === 'expense')
    .map(c => ({ label: c.category, value: c.total }))
    .sort((a, b) => b.value - a.value);
  donutChart($('chart-categories'), expenses.slice(0, 8));
}

$('tx-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: $('tx-type').value,
        amount: parseFloat($('tx-amount').value),
        category: $('tx-category').value,
        description: $('tx-description').value,
        date: $('tx-date').value
      })
    });
    e.target.reset();
    setDefaultDate();
    showStatus('Movimento adicionado!');
    refresh();
  } catch (err) {
    showStatus(err.message, true);
  }
});

$('tx-table').addEventListener('click', async (e) => {
  const btn = e.target.closest('.delete-btn');
  if (!btn) return;
  try {
    await api(`/api/transactions/${btn.dataset.id}`, { method: 'DELETE' });
    refresh();
  } catch (err) {
    showStatus(err.message, true);
  }
});

$('filter-month').addEventListener('change', () => renderTransactions(allTransactions));
$('clear-filter').addEventListener('click', () => {
  $('filter-month').value = '';
  renderTransactions(allTransactions);
});

function setDefaultDate() {
  $('tx-date').value = new Date().toISOString().slice(0, 10);
}

setDefaultDate();
refresh().catch(err => showStatus(err.message, true));
