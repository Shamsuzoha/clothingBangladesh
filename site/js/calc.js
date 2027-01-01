const DATA = __DATA__;

// Landed cost. Money in US dollars, rates in percent.
function landed({ to, product, qty, price, freight, mode, origin }) {
  const goods = qty * price;
  const r = { goods, freight, fees: 0, tax: 0, taxName: 'VAT', taxRate: 0 };
  const eu = to in DATA.eu.vat;
  if (to === 'us') {
    r.rate = DATA.products[product].usTotal;
    r.duty = (goods * r.rate) / 100;
    r.fees = Math.min(Math.max((goods * DATA.us.mpf) / 100, DATA.us.mpfMin), DATA.us.mpfMax) + (mode === 'sea' ? (goods * DATA.us.hmf) / 100 : 0);
  } else {
    const c = eu ? DATA.eu : DATA[to];
    r.rate = origin ? c.preference : c.normal;
    // The UK and EU charge duty on price plus freight. Canada and Australia leave freight out.
    r.duty = ((goods + (eu || to === 'uk' ? freight : 0)) * r.rate) / 100;
    r.taxRate = eu ? DATA.eu.vat[to] : c.vat ?? c.gst;
    if (c.gst) r.taxName = 'GST';
    r.tax = ((goods + r.duty + (to === 'ca' ? 0 : freight)) * r.taxRate) / 100;
  }
  r.total = goods + freight + r.duty + r.fees;
  r.each = r.total / qty;
  return r;
}
const piecesForLot = (kg, perPiece) => Math.ceil(kg / perPiece - 1e-9);
const OZ = 33.9057; // 1 oz per square yard in grams per square metre

const money = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const byId = (id) => document.getElementById(id);

const calc = byId('landed');
if (calc) {
  const f = calc.elements;
  const option = (value, text) => new Option(text, value);
  f.to.append(option('us', 'United States'), option('uk', 'United Kingdom'), option('ca', 'Canada'), option('au', 'Australia'));
  const group = document.createElement('optgroup');
  group.label = 'European Union';
  group.append(...Object.keys(DATA.eu.vat).map((c) => option(c, c)));
  f.to.append(group);
  f.product.append(...Object.entries(DATA.products).map(([k, p]) => option(k, p.name)));

  const row = (name, value, cls = '') => {
    const div = document.createElement('div');
    div.className = cls;
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = name;
    dd.textContent = value;
    div.append(dt, dd);
    return div;
  };
  const update = () => {
    byId('c-origin').hidden = f.to.value === 'us';
    const input = { to: f.to.value, product: f.product.value, qty: Math.floor(+f.qty.value), price: +f.price.value, freight: +f.freight.value, mode: f.mode.value, origin: f.origin.checked };
    if (!(input.qty > 0 && input.price > 0 && input.freight >= 0)) { byId('c-out').replaceChildren(); byId('c-note').textContent = 'Enter the number of pieces and a price to see the result.'; return; }
    const r = landed(input);
    const sell = +f.sell.value;
    const rows = [row('Goods', money(r.goods)), row('Freight and insurance', money(r.freight)), row(`Import duty, ${r.rate}%`, money(r.duty))];
    if (r.fees) rows.push(row('US customs fees', money(r.fees)));
    rows.push(row('Landed cost', money(r.total)), row('Per piece', money(r.each), 'sum'));
    if (r.tax) rows.push(row(`${r.taxName} to pay at the border, ${r.taxRate}%`, money(r.tax)));
    if (sell > 0) rows.push(row(`Margin at ${money(sell)}`, `${money(sell - r.each)} (${Math.round(((sell - r.each) / sell) * 100)}%)`));
    byId('c-out').replaceChildren(...rows);
    byId('c-note').textContent = (r.tax ? `Businesses registered for ${r.taxName} can normally reclaim it, so it isn’t in the landed cost. ` : '') + `An estimate using rates checked on ${DATA.checkedNice}. Your customs broker confirms the final figures.`;
  };
  calc.addEventListener('input', update);
  calc.addEventListener('submit', (e) => e.preventDefault());
  update();
}

const lot = byId('lot');
if (lot) {
  const update = () => {
    const kg = +lot.elements.kg.value;
    const per = +lot.elements.per.value;
    byId('lot-out').textContent = kg > 0 && per > 0 ? `${piecesForLot(kg, per).toLocaleString('en-US')} pieces in that colour` : 'Enter both numbers';
  };
  lot.addEventListener('input', update);
  lot.addEventListener('submit', (e) => e.preventDefault());
  update();
}

const weight = byId('weight');
if (weight) {
  const { gsm, oz } = weight.elements;
  gsm.addEventListener('input', () => { oz.value = gsm.value ? (gsm.value / OZ).toFixed(1) : ''; });
  oz.addEventListener('input', () => { gsm.value = oz.value ? Math.round(oz.value * OZ) : ''; });
  weight.addEventListener('submit', (e) => e.preventDefault());
}
