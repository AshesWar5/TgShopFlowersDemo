(() => {
  'use strict';

  /* ================= Helpers ================= */
  const $ = (s, r = document) => r.querySelector(s);
  const tg = window.Telegram && window.Telegram.WebApp;
  const IN_TG = !!(tg && tg.platform && tg.platform !== 'unknown');
  const params = new URLSearchParams(location.search);
  const KEY = 'flowers-demo-v2';
  const SHOP = window.SHOP || { name: '', has: false, title: 'Ваш магазин', withName: (h) => h };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('ru-RU') + ' ₽';
  const IMG = (id) => (String(id).startsWith('data:') ? id : `assets/products/${id}.jpg`);
  const hhmm = (t) => new Date(t).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'только что';
    if (m < 60) return `${m} мин назад`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h} ч назад`;
    return new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  };
  const plural = (n, a, b, c) => {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return a;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return b;
    return c;
  };
  const haptic = (kind = 'light') => {
    if (!IN_TG || !tg.HapticFeedback) return;
    try {
      if (kind === 'success' || kind === 'error' || kind === 'warning') tg.HapticFeedback.notificationOccurred(kind);
      else tg.HapticFeedback.impactOccurred(kind);
    } catch (e) { /* noop */ }
  };

  const CATS = window.SC_CATEGORIES;
  const catName = (id) => (CATS.find((c) => c.id === id) || {}).name || '';

  // Delivery: dates, intervals, pickup points (условные — под магазин подставляются его адреса и зоны)
  const SLOTS = [[9, 12], [12, 15], [15, 18], [18, 21], [21, 23]];
  const slotLabel = (i) => `${SLOTS[i][0]}:00–${SLOTS[i][1]}:00`;
  const slotOkToday = (i) => SLOTS[i][1] >= new Date().getHours() + 3;
  const isoDay = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const qn = (n) => `«${esc(n).replace(/«/g, '„').replace(/»/g, '“')}»`; // «Букет „Утро“»
  const dayLabel = (iso) => {
    if (iso === isoDay(0)) return 'Сегодня';
    if (iso === isoDay(1)) return 'Завтра';
    if (iso === isoDay(-1)) return 'Вчера';
    return new Date(iso + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' });
  };
  const PICKUP = { pickup1: 'салон у м. Белорусская', pickup2: 'салон у м. Таганская' };
  const FEE = 490, FREE_FROM = 7000;
  const BUDGETS = [[3000, 'до 3 000 ₽'], [5000, 'до 5 000 ₽'], [10000, 'до 10 000 ₽'], ['max', 'от 10 000 ₽']];

  /* ================= Icons ================= */
  const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
  const I = {
    search: sv('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    bag: sv('<path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/>'),
    heart: sv('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>'),
    home: sv('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'),
    box: sv('<path d="M4 8l8-4 8 4v8l-8 4-8-4V8Z"/><path d="M4 8l8 4 8-4M12 12v8"/>'),
    chart: sv('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
    tag: sv('<path d="M3 12V4h8l10 10-8 8L3 12Z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
    percent: sv('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
    send: sv('<path d="M21 3 3 10.5l7 2.5 2.5 7L21 3Z"/><path d="m10 13 4-4"/>'),
    back: sv('<path d="m15 5-7 7 7 7"/>'),
    plus: sv('<path d="M12 5v14M5 12h14"/>'),
    x: sv('<path d="M6 6l12 12M18 6 6 18"/>'),
    check: sv('<path d="m5 12 5 5 9-10"/>'),
    pin: sv('<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11Z"/><circle cx="12" cy="10" r="2.2"/>'),
    truck: sv('<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
    bell: sv('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
    reset: sv('<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4h4"/>'),
    info: sv('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    spark: sv('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
    image: sv('<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8 8"/>'),
    trash: sv('<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>'),
    chat: sv('<path d="M5 18 3 21V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5Z"/>'),
    camera: sv('<path d="M4 8h3l2-3h6l2 3h3v11H4V8Z"/><circle cx="12" cy="13" r="3.5"/>'),
    gift: sv('<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11M12 9c-2-4-6-4-6-1.5S10 9 12 9Zm0 0c2-4 6-4 6-1.5S14 9 12 9Z"/>'),
    cal: sv('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
    flower: sv('<circle cx="12" cy="9" r="2.5"/><path d="M12 6.5c0-3 3-3 3 0s-3 2.5-3 2.5M12 6.5c0-3-3-3-3 0s3 2.5 3 2.5M14.5 9c3 0 3 3 0 3M9.5 9c-3 0-3 3 0 3M12 11.5V21M12 17c-2-2-5-2-6-1 1 2 4 2 6 1Z"/>'),
    card: sv('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m3 7 9 6 9-6"/>')
  };

  /* ================= State ================= */
  const now = Date.now();
  const M = 60000;
  const H = 3600000;

  function seedOrders() {
    const mk = (num, minsAgo, status, customer, delivery, lines, extra = {}) => {
      const items = lines.map(([pid, size, qty]) => {
        const p = window.SC_PRODUCTS.find((x) => x.id === pid);
        const v = p.sizes.find((x) => x.s === size);
        return { pid, size, label: p.sizes.length > 1 ? size : '', qty, price: v.p, name: p.name, img: p.img[0] };
      });
      const sub = items.reduce((s, i) => s + i.price * i.qty, 0);
      const fee = delivery.type === 'courier' && sub < FREE_FROM ? FEE : 0;
      return {
        id: 'o' + num, num, createdAt: now - minsAgo * M, status, mine: false, customer, delivery, pay: 'transfer', comment: '',
        items, sub, fee, total: sub + fee, photo: false, ...extra
      };
    };
    const later = SLOTS.findIndex((_, i) => slotOkToday(i));
    const todaySlot = later < 0 ? 4 : later;
    const tday = later < 0 ? isoDay(1) : isoDay(0);
    return [
      mk(1046, 6, 'new', { name: 'Дмитрий С.', phone: '+7 916 *** 24 51' },
        { type: 'courier', date: tday, slot: todaySlot, addr: 'ул. Профсоюзная, 56, кв. 12', recipient: { name: 'Анна', phone: '+7 925 *** 18 07' }, anon: false, askAddr: false, card: 'С днём рождения, любимая!' },
        [['f03', '25 шт', 1], ['f23', 'шт', 1]]),
      mk(1045, 41, 'assembling', { name: 'Марина К.', phone: '+7 903 *** 55 30' },
        { type: 'pickup1', date: tday, slot: Math.min(4, todaySlot + 1), card: '' },
        [['f08', 'M', 1]], { pay: 'cash' }),
      mk(1044, 95, 'ready', { name: 'Сергей П.', phone: '+7 985 *** 61 44' },
        { type: 'courier', date: isoDay(0), slot: 1, addr: '', recipient: { name: 'Ольга Николаевна', phone: '+7 926 *** 03 92' }, anon: true, askAddr: true, card: 'С юбилеем! Здоровья и радости.' },
        [['f21', '25 роз', 1]], { photo: true }),
      mk(1043, 26 * 60, 'done', { name: 'Екатерина В.', phone: '+7 977 *** 70 15' },
        { type: 'courier', date: isoDay(-1), slot: 3, addr: 'Ленинский пр-т, 30, офис 4', recipient: null, anon: false, askAddr: false, card: '' },
        [['f14', '25 шт', 1]], { photo: true })
    ];
  }

  function seed() {
    return {
      v: 1,
      products: clone(window.SC_PRODUCTS).map((p) => ({ ...p, visible: true, sync: true })),
      cart: [],
      favs: ['f08'],
      orders: seedOrders(),
      promo: { active: false, title: 'Зимние выходные', percent: 15, cat: 'author', hours: 72, endsAt: 0 },
      log: [
        { t: now - 22 * M, h: 'Продан «Букет дня „Утро“» — в посте теперь «Осталось: 3»' },
        { t: now - 48 * M, h: 'Опубликован пост «Композиция „Новогодняя“»' },
        { t: now - 85 * M, h: 'Букет закончился — пост «Букет дня „Нежный“» удалён из канала' }
      ],
      dates: [],
      nextNum: 1047,
      nextPost: 2215,
      waitlist: 7,
      hints: {}
    };
  }

  let S;
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const d = JSON.parse(raw); if (d && d.v === 1) return d; }
    } catch (e) { /* storage unavailable */ }
    return seed();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore quota / private mode */ }
  }
  S = load();

  const ui = {
    role: (params.get('role') || SHOP.role) === 'seller' ? 'seller' : 'client',
    ctab: 'catalog',
    stab: 'dash',
    stack: [],
    cat: 'all',
    budget: null,
    q: '',
    pq: '',
    pfilter: 'all',
    ofilter: 'new',
    sel: {},
    draft: null,
    co: null,
    dt: null,
    flash: null,
    lastKey: '',
    scroll: {}
  };

  /* ================= Domain ================= */
  const prod = (id) => S.products.find((p) => p.id === id);
  const stock = (p) => p.sizes.reduce((s, x) => s + x.q, 0);
  const avail = (p) => p.sizes.filter((x) => x.q > 0);
  const single = (p) => p.sizes.length === 1;
  const promoOn = () => S.promo.active && S.promo.endsAt > Date.now();
  const inPromo = (p) => promoOn() && (S.promo.cat === 'all' || S.promo.cat === p.cat);
  // price of one variant, with the running promo applied
  function vprice(p, v) {
    let price = v.p, old = v.o || null;
    if (inPromo(p)) {
      old = old || price;
      price = Math.round((price * (1 - S.promo.percent / 100)) / 10) * 10;
    }
    return { price, old, off: old ? Math.round((1 - price / old) * 100) : 0 };
  }
  // the cheapest available variant — for cards and filters
  function fromPrice(p) {
    const list = avail(p).length ? avail(p) : p.sizes;
    const v = list.reduce((a, b) => (b.p < a.p ? b : a), list[0]);
    const pr = vprice(p, v);
    return { ...pr, from: new Set(list.map((x) => x.p)).size > 1 };
  }
  const cartCount = () => S.cart.reduce((s, i) => s + i.qty, 0);
  const cartSum = () => S.cart.reduce((s, c) => { const p = prod(c.pid); const v = p && p.sizes.find((x) => x.s === c.size); return v ? s + vprice(p, v).price * c.qty : s; }, 0);
  const newOrders = () => S.orders.filter((o) => o.status === 'new').length;
  const addLog = (h) => { S.log.unshift({ t: Date.now(), h }); S.log = S.log.slice(0, 30); };
  const varLabel = (p, s) => (single(p) ? '' : s);

  const STEPS = ['new', 'assembling', 'ready', 'done'];
  const isCourier = (o) => o.delivery.type === 'courier';
  function statusLabel(o, st = o.status) {
    return {
      new: 'Новый', assembling: 'Собирается',
      ready: isCourier(o) ? 'В пути' : 'Готов к выдаче',
      done: isCourier(o) ? 'Доставлен' : 'Выдан',
      cancelled: 'Отменён'
    }[st];
  }
  const statusCls = { new: 'accent', assembling: 'info', ready: 'warn', done: 'ok', cancelled: 'danger' };
  const whenText = (d) => `${dayLabel(d.date)}, ${slotLabel(d.slot)}`;
  const deliveryText = (d) => (d.type === 'courier'
    ? `Курьер · ${whenText(d)}`
    : `Самовывоз · ${PICKUP[d.type]} · ${whenText(d)}`);
  const addrText = (d) => (d.type !== 'courier' ? '' : d.askAddr ? 'Адрес уточним у получателя' : esc(d.addr));

  /* ================= Toast ================= */
  let toastTimer;
  function toast(title, text = '', icon = I.check, img = null) {
    const el = $('#toast');
    el.innerHTML = `<div class="ic">${img ? `<img src="${img}" alt="">` : icon}</div><div><b>${title}</b>${text ? `<span>${text}</span>` : ''}</div>`;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  /* ================= Navigation ================= */
  const current = () => ui.stack[ui.stack.length - 1] || { v: ui.role === 'client' ? ui.ctab : ui.stab };
  function push(view) { saveScroll(); ui.stack.push(view); render(); }
  function back() { if (ui.stack.length) { ui.stack.pop(); render(); } }
  function setTab(t) {
    saveScroll();
    ui.stack = [];
    if (ui.role === 'client') ui.ctab = t; else ui.stab = t;
    render();
  }
  function setRole(r, tab) {
    if (ui.role === r && !tab) return;
    saveScroll();
    ui.role = r;
    ui.stack = [];
    if (tab) { if (r === 'client') ui.ctab = tab; else ui.stab = tab; }
    haptic('medium');
    render();
  }
  const keyOf = (v) => v.v + ':' + (v.id || '') + ':' + ui.role;
  function saveScroll() { const sc = $('#screen'); if (sc) ui.scroll[ui.lastKey] = sc.scrollTop; }

  /* ================= Shared bits ================= */
  function cardHTML(p) {
    const pr = fromPrice(p);
    const av = avail(p);
    const sold = !av.length;
    const st = stock(p);
    const fav = S.favs.includes(p.id);
    let ribbon = '';
    if (sold) ribbon = 'Нет в наличии';
    else if (p.tag) ribbon = esc(p.tag);
    let line;
    if (sold) line = 'Сообщим о поступлении';
    else if (single(p)) line = st <= 2 ? `<span class="low">${st === 1 ? 'остался последний' : `осталось ${st}`}</span>` : 'в наличии';
    else line = av.map((x) => esc(x.s)).join(' · ');
    return `
      <div class="card ${sold ? 'soldout' : ''}">
        <button class="ph" data-a="open" data-id="${p.id}" style="width:100%">
          <img src="${IMG(p.img[0])}" alt="${esc(p.name)}" loading="lazy">
          ${pr.off && !sold ? `<span class="off">−${pr.off}%</span>` : ''}
          ${ribbon ? `<span class="ribbon">${ribbon}</span>` : ''}
        </button>
        <button class="fav ${fav ? 'on' : ''}" data-a="fav" data-id="${p.id}" aria-label="В избранное">${I.heart}</button>
        <div data-a="open" data-id="${p.id}">
          <div class="brand">${esc(p.brand || catName(p.cat))}</div>
          <div class="name">${esc(p.name)}</div>
          <div class="prices"><span class="now">${pr.from ? 'от ' : ''}${fmt(pr.price)}</span>${pr.old ? `<span class="was">${fmt(pr.old)}</span>` : ''}</div>
          <div class="sz">${line}</div>
        </div>
      </div>`;
  }

  function bannerHTML(preview = false) {
    if (promoOn() || preview) {
      const pr = S.promo;
      const n = S.products.filter((p) => pr.cat === 'all' || pr.cat === p.cat).length;
      const sample = S.products.find((p) => pr.cat === 'all' || p.cat === pr.cat) || S.products[0];
      return `
        <div class="banner hot">
          <div class="kicker">${pr.cat === 'all' ? 'На весь каталог' : esc(catName(pr.cat))} · ${n} ${plural(n, 'букет', 'букета', 'букетов')}</div>
          <div class="ttl">${esc(pr.title || 'Акция')} −${pr.percent}%</div>
          <div class="txt">Скидка уже применена к ценам</div>
          <div class="timer" data-timer="${preview && !promoOn() ? Date.now() + pr.hours * H : pr.endsAt}"></div>
          <img src="${IMG(sample.img[0])}" alt="">
        </div>`;
    }
    return `
      <div class="banner">
        <div class="kicker" style="color:var(--accent-2)">Доставка по Москве</div>
        <div class="ttl">Привезём букет к нужному часу</div>
        <div class="txt">Выберите день и интервал при оформлении. Перед отправкой пришлём фото букета</div>
        <img src="${IMG('f08_0')}" alt="">
      </div>`;
  }

  function hintHTML(id, html) {
    if (S.hints[id]) return '';
    return `<div class="hint">${I.info}<div>${html}</div><button data-a="hint" data-id="${id}" aria-label="Скрыть">${I.x}</button></div>`;
  }

  function postText(p) {
    const av = avail(p);
    let t = `<b>${esc(p.name)}</b>\n`;
    if (p.comp) t += `${esc(p.comp)}\n`;
    t += '\n';
    if (single(p)) {
      const pr = vprice(p, p.sizes[0]);
      t += pr.old ? `Цена <s>${fmt(pr.old)}</s> <b>${fmt(pr.price)}</b>` : `Цена <b>${fmt(pr.price)}</b>`;
      t += `\nОсталось: ${stock(p)}`;
    } else {
      t += av.length ? av.map((v) => { const pr = vprice(p, v); return `${esc(v.s)} — ${pr.old ? `<s>${fmt(pr.old)}</s> ` : ''}<b>${fmt(pr.price)}</b>`; }).join('\n') : 'Нет в наличии';
    }
    t += '\n\nДоставка по Москве от 2 часов';
    return t;
  }
  function postHTML(p, opts = {}) {
    const av = avail(p);
    if ((!av.length || !p.visible) && p.sync && !opts.forceFull) {
      return `<div class="tgpost deleted">Публикация ${qn(p.name)} удалена автоматически — букет закончился</div>`;
    }
    const views = (((p.post * 37) % 30) / 10 + 1.2).toFixed(1).replace('.', ',');
    return `
      <div class="tgpost">
        ${ui.flash === p.id ? '<div class="flash"></div>' : ''}
        <img class="pimg" src="${IMG(p.img[0])}" alt="" loading="lazy">
        <div class="body">${postText(p)}</div>
        <div class="meta"><span>👁 ${views}K</span><span>изменено ${hhmm(Date.now() - ((p.post % 50) * M))}</span></div>
        <button class="kb" data-a="fromChannel" data-id="${p.id}">💐 Заказать в приложении</button>
      </div>`;
  }

  /* ================= Client views ================= */
  const V = {};

  const fitsBudget = (p) => {
    if (!ui.budget) return true;
    const prices = avail(p).map((v) => vprice(p, v).price);
    if (!prices.length) return false;
    return ui.budget === 'max' ? Math.max(...prices) >= 10000 : Math.min(...prices) <= ui.budget;
  };

  V.catalog = () => ({
    html: `
      <div class="hdr">
        <div class="logo-mark"><img src="assets/img/logo.svg" alt=""></div>
        <div class="grow"><h1>${esc(SHOP.title)}</h1><div class="sub">Цветы с доставкой по Москве</div></div>
        <button class="icon-btn" data-a="tab" data-t="cart" aria-label="Корзина">${I.bag}${cartCount() ? `<span class="badge">${cartCount()}</span>` : ''}</button>
      </div>
      <label class="search">${I.search}<input id="q" type="search" placeholder="Розы, тюльпаны, коробка…" value="${esc(ui.q)}" autocomplete="off"></label>
      ${hintHTML('c1', (SHOP.has ? `<b>Так может выглядеть приложение «${esc(SHOP.name)}».</b> Сейчас здесь букеты для примера — в вашем будут ваши.` : '<b>Это демо на примере цветочного магазина.</b> С вашим названием и букетами всё будет выглядеть так же.') + ' Выберите бюджет — останется только то, что можно собрать сегодня. Вверху можно переключиться на режим продавца.')}
      ${bannerHTML()}
      <div class="chips">${CATS.map((c) => `<button class="chip ${ui.cat === c.id ? 'on' : ''}" data-a="cat" data-id="${c.id}">${c.name}</button>`).join('')}</div>
      <div class="chips-label">Бюджет</div>
      <div class="chips">
        <button class="chip sm ${!ui.budget ? 'on' : ''}" data-a="budget" data-id="">Любой</button>
        ${BUDGETS.map(([v, l]) => `<button class="chip sm ${String(ui.budget) === String(v) ? 'on' : ''}" data-a="budget" data-id="${v}">${l}</button>`).join('')}
      </div>
      <div id="pgrid">${gridHTML()}</div>`
  });

  function gridHTML() {
    const q = ui.q.trim().toLowerCase();
    const list = S.products.filter((p) => p.visible
      && (ui.cat === 'all' || p.cat === ui.cat)
      && (!q || (p.name + ' ' + (p.brand || '') + ' ' + (p.comp || '') + ' ' + catName(p.cat)).toLowerCase().includes(q)));
    const inStock = list.filter((p) => avail(p).length && fitsBudget(p));
    const sold = ui.budget ? [] : list.filter((p) => !avail(p).length);
    if (!inStock.length && !sold.length) {
      return `<div class="empty"><div class="ico">${I.search}</div><b>Ничего не нашлось</b>Попробуйте другой бюджет или категорию</div>`;
    }
    const bl = ui.budget ? (BUDGETS.find(([v]) => String(v) === String(ui.budget)) || [])[1] : '';
    return `
      <div class="result-line"><span>${inStock.length} ${plural(inStock.length, 'позиция', 'позиции', 'позиций')} можно заказать сегодня${bl ? ` · ${bl}` : ''}</span></div>
      <div class="grid">${inStock.map(cardHTML).join('')}</div>
      ${sold.length ? `<div class="section-t"><h3>Нет в наличии</h3><span>сообщим о поступлении</span></div><div class="grid">${sold.map(cardHTML).join('')}</div>` : ''}`;
  }

  V.product = ({ id }) => {
    const p = prod(id);
    if (!p) return V.catalog();
    const av = avail(p);
    if (single(p) && av.length) ui.sel[id] = p.sizes[0].s;
    const sel = ui.sel[id];
    const selV = p.sizes.find((x) => x.s === sel && x.q > 0);
    const pr = selV ? vprice(p, selV) : fromPrice(p);
    const fav = S.favs.includes(id);
    const isExtra = p.cat === 'extra';
    return {
      noTabs: true,
      html: `
        <div class="pd-float"><div class="row">
          ${IN_TG ? '<span></span>' : `<button class="glass-btn" data-a="back" aria-label="Назад">${I.back}</button>`}
          <button class="glass-btn ${fav ? 'on' : ''}" data-a="fav" data-id="${id}" aria-label="В избранное">${I.heart}</button>
        </div></div>
        <div class="gallery">
          <div class="track" data-gallery>${p.img.map((im) => `<img src="${IMG(im)}" alt="">`).join('')}</div>
          ${p.img.length > 1 ? `<div class="dots">${p.img.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}
        </div>
        <div class="pd">
          <div class="brand">${esc(p.brand || catName(p.cat))}</div>
          <h2>${esc(p.name)}</h2>
          <div class="price-row">
            <span class="now">${!selV && pr.from ? 'от ' : ''}${fmt(pr.price)}</span>
            ${pr.old ? `<span class="was">${fmt(pr.old)}</span><span class="pill accent">−${pr.off}%</span>` : ''}
          </div>
          ${single(p) && av.length ? `<div class="stock-note">${stock(p) === 1 ? 'Остался последний — успейте заказать' : `Осталось ${stock(p)} — собрано сегодня`}</div>` : ''}

          ${!single(p) ? `
            <div class="block-t"><b>${/^[SML]$/.test(p.sizes[0].s) ? 'Размер букета' : 'Количество'}</b>${p.height ? `<span class="hint-s">${esc(p.height)}</span>` : ''}</div>
            ${av.length ? `
              <div class="sizes var">${p.sizes.map((x) => `
                <button class="size ${x.q <= 0 ? 'off' : ''} ${sel === x.s && x.q > 0 ? 'on' : ''}" ${x.q <= 0 ? 'disabled' : ''} data-a="pick" data-id="${id}" data-s="${esc(x.s)}">
                  ${esc(x.s)}<small>${x.q > 0 ? fmt(vprice(p, x).price) : 'нет'}</small>
                </button>`).join('')}
              </div>
              ${selV && selV.q === 1 ? '<div class="stock-note">Остался последний — успейте заказать</div>' : ''}` : ''}` : ''}
          ${!av.length ? `<div class="toggle-row" style="margin-top:18px"><div class="t"><b>Сейчас нет в наличии</b><span>Сообщим в Telegram, когда появится</span></div></div>` : ''}

          <div class="block-t"><b>Описание</b></div>
          <div class="desc">${esc(p.desc || '')}</div>
          ${p.comp ? `<div class="spec"><div><span>Состав</span><b>${esc(p.comp)}</b></div>${p.height && single(p) ? `<div><span>Размер</span><b>${esc(p.height)}</b></div>` : ''}</div>` : ''}

          ${isExtra ? `
          <div class="info-list"><div class="row">${I.gift}<div><b>Добавим к букету</b><span>Положите в корзину вместе с букетом — привезём в одном заказе</span></div></div></div>` : `
          <div class="info-list">
            <div class="row">${I.truck}<div><b>Доставка по Москве от 2 часов</b><span>В пределах МКАД — ${fmt(FEE)}, от ${fmt(FREE_FROM)} — бесплатно. День и интервал выбираете сами</span></div></div>
            <div class="row">${I.camera}<div><b>Фото букета перед отправкой</b><span>Пришлём в Telegram, чтобы вы увидели свой букет</span></div></div>
            <div class="row">${I.pin}<div><b>Самовывоз</b><span>Салоны у м. Белорусская и м. Таганская, с 8:00 до 22:00</span></div></div>
          </div>`}
          <div class="post-ref">Публикация в канале №${p.post} · обновляется автоматически</div>
        </div>`,
      bottom: av.length ? `
        <div class="buybar">
          <div class="sum"><small>${selV && !single(p) ? esc(selV.s) : 'Цена'}</small><b>${fmt(pr.price)}</b></div>
          <button class="btn primary grow" data-a="add" data-id="${id}" ${selV ? '' : 'disabled'}>${selV ? I.bag + ' В корзину' : 'Выберите вариант'}</button>
        </div>` : `
        <div class="buybar"><button class="btn light grow" data-a="notify" data-id="${id}">${I.bell} Сообщить о поступлении</button></div>`
    };
  };

  V.favs = () => {
    const list = S.favs.map(prod).filter((p) => p && p.visible);
    return {
      html: `
        <div class="hdr"><div class="grow"><h1>Избранное</h1><div class="sub">${list.length} ${plural(list.length, 'позиция', 'позиции', 'позиций')}</div></div></div>
        ${list.length ? `<div class="grid" style="margin-top:6px">${list.map(cardHTML).join('')}</div>`
          : `<div class="empty"><div class="ico">${I.heart}</div><b>Пока пусто</b>Нажмите на сердечко у букета, чтобы сохранить его здесь</div>`}`
    };
  };

  V.cart = () => {
    const lines = S.cart.map((c) => ({ c, p: prod(c.pid) })).filter((x) => x.p);
    if (!lines.length) {
      return {
        html: `
          <div class="hdr"><div class="grow"><h1>Корзина</h1></div></div>
          <div class="empty"><div class="ico">${I.bag}</div><b>Корзина пуста</b>Выберите букет в каталоге — оформление займёт меньше минуты</div>
          <div class="pad"><button class="btn light block" data-a="tab" data-t="catalog">Перейти в каталог</button></div>`
      };
    }
    let total = 0, oldTotal = 0;
    const items = lines.map(({ c, p }) => {
      const v = p.sizes.find((x) => x.s === c.size);
      const pr = vprice(p, v || p.sizes[0]);
      const max = v ? v.q : 0;
      total += pr.price * c.qty;
      oldTotal += (pr.old || pr.price) * c.qty;
      return `
        <div class="cart-item">
          <img src="${IMG(p.img[0])}" alt="" data-a="open" data-id="${p.id}">
          <div class="meta">
            <div class="brand">${esc(p.brand || catName(p.cat))}</div>
            <div class="name">${esc(p.name)}</div>
            <div class="opt">${varLabel(p, c.size) ? esc(c.size) : ''}${max <= c.qty ? `${varLabel(p, c.size) ? ' · ' : ''}больше нет в наличии` : ''}</div>
            <div class="bottom">
              <b>${fmt(pr.price * c.qty)}</b>
              <div class="stepper">
                <button data-a="cq" data-k="${c.pid}|${esc(c.size)}" data-d="-1">−</button><span>${c.qty}</span><button data-a="cq" data-k="${c.pid}|${esc(c.size)}" data-d="1" ${c.qty >= max ? 'disabled' : ''}>+</button>
              </div>
            </div>
          </div>
          <button class="x" data-a="cdel" data-k="${c.pid}|${esc(c.size)}" aria-label="Удалить">${I.x}</button>
        </div>`;
    }).join('');
    const extras = S.products.filter((p) => p.cat === 'extra' && p.visible && avail(p).length && !S.cart.some((c) => c.pid === p.id));
    const hasFlowers = lines.some(({ p }) => p.cat !== 'extra');
    return {
      html: `
        <div class="hdr"><div class="grow"><h1>Корзина</h1><div class="sub">${cartCount()} ${plural(cartCount(), 'позиция', 'позиции', 'позиций')} · букеты резервируются при оформлении</div></div></div>
        ${items}
        ${extras.length ? `
          <div class="section-t" style="padding-top:12px"><h3>Добавить к букету</h3><span>привезём вместе</span></div>
          <div class="upsell">${extras.map((p) => { const v = p.sizes[0]; return `
            <div class="up">
              <img src="${IMG(p.img[0])}" alt="" data-a="open" data-id="${p.id}">
              <b>${esc(p.name)}</b>
              <span>${fmt(vprice(p, v).price)}</span>
              <button data-a="addx" data-id="${p.id}" aria-label="Добавить">${I.plus}</button>
            </div>`; }).join('')}</div>` : ''}
        <div class="summary">
          <div class="ln"><span>Товары</span><span>${fmt(oldTotal)}</span></div>
          ${oldTotal > total ? `<div class="ln disc"><span>Скидка</span><span>−${fmt(oldTotal - total)}</span></div>` : ''}
          ${hasFlowers ? `<div class="ln"><span>Доставка по Москве</span><span>${total >= FREE_FROM ? 'бесплатно' : fmt(FEE)}</span></div>` : ''}
          ${hasFlowers && total < FREE_FROM ? `<div class="ln" style="font-size:12.5px;color:var(--muted)"><span>До бесплатной доставки</span><span>${fmt(FREE_FROM - total)}</span></div>` : ''}
          <div class="ln total"><span>Итого</span><span>${fmt(total)}</span></div>
        </div>`,
      bottom: `<div class="buybar"><div class="sum"><small>Итого</small><b>${fmt(total)}</b></div><button class="btn primary grow" data-a="checkout">Оформить заказ</button></div>`
    };
  };

  V.checkout = () => {
    if (!ui.co) {
      const u = IN_TG && tg.initDataUnsafe && tg.initDataUnsafe.user;
      const todayOk = SLOTS.some((_, i) => slotOkToday(i));
      ui.co = {
        name: u ? [u.first_name, u.last_name].filter(Boolean).join(' ') : '', phone: '',
        del: 'courier', day: todayOk ? 'today' : 'tomorrow', date: isoDay(2), slot: null,
        who: 'other', rname: '', rphone: '', anon: false, askAddr: false, addr: '', flat: '',
        cardOn: true, card: '', pay: 'transfer', comment: ''
      };
    }
    const co = ui.co;
    const sub = cartSum();
    const courier = co.del === 'courier';
    const fee = courier && sub < FREE_FROM ? FEE : 0;
    const isToday = co.day === 'today';
    const todayOk = SLOTS.some((_, i) => slotOkToday(i));
    if (co.slot !== null && isToday && !slotOkToday(co.slot)) co.slot = null;
    if (!courier && co.pay === 'cash') { /* ok */ } else if (courier && co.pay === 'cash') co.pay = 'transfer';
    const opt = (group, val, title, subt, right = '', disabled = false) => `
      <button class="opt-card ${co[group] === val ? 'on' : ''}" data-a="co" data-g="${group}" data-v="${val}" ${disabled ? 'disabled' : ''}>
        <span class="radio"></span><span class="t"><b>${title}</b><span>${subt}</span></span>${right ? `<span class="r">${right}</span>` : ''}
      </button>`;
    const sw = (k, title, subt) => `<button class="toggle-row" style="width:100%;text-align:left" data-a="cotoggle" data-k="${k}"><span class="t"><b>${title}</b><span>${subt}</span></span><span class="switch ${co[k] ? 'on' : ''}"></span></button>`;
    const dayChip = (v, l, dis = false) => `<button class="chip sm ${co.day === v ? 'on' : ''}" data-a="co" data-g="day" data-v="${v}" ${dis ? 'disabled' : ''}>${l}</button>`;
    return {
      noTabs: true,
      html: `
        <div class="hdr">${IN_TG ? '' : `<button class="back-btn" data-a="back">${I.back}</button>`}<div class="grow"><h1>Оформление</h1><div class="sub">Флорист подтвердит заказ в Telegram</div></div></div>
        <div class="form">
          <div class="fgroup"><div class="lbl">Получение</div>
            ${opt('del', 'courier', 'Курьер по Москве', 'В пределах МКАД, к выбранному интервалу', fee ? fmt(FEE) : 'бесплатно')}
            ${opt('del', 'pickup1', 'Самовывоз — м. Белорусская', 'С 8:00 до 22:00', 'бесплатно')}
            ${opt('del', 'pickup2', 'Самовывоз — м. Таганская', 'С 8:00 до 22:00', 'бесплатно')}
          </div>
          <div class="fgroup"><div class="lbl">${courier ? 'Когда доставить' : 'Когда заберёте'}</div>
            <div class="chips" style="padding:0 0 10px">
              ${dayChip('today', 'Сегодня', !todayOk)}${dayChip('tomorrow', 'Завтра')}${dayChip('date', 'Другая дата')}
            </div>
            ${co.day === 'date' ? `<label class="field"><span>Дата</span><input class="input" type="date" data-f="co.date" value="${esc(co.date)}" min="${isoDay(0)}"></label>` : ''}
            <div class="slots">${SLOTS.map((_, i) => { const dis = isToday && !slotOkToday(i); return `<button class="slot ${co.slot === i ? 'on' : ''}" data-a="slot" data-id="${i}" ${dis ? 'disabled' : ''}>${slotLabel(i)}</button>`; }).join('')}</div>
            ${isToday ? '<div class="calc" style="margin-top:8px;color:var(--muted)">Сегодня — интервалы, к которым успеем собрать и привезти букет</div>' : ''}
          </div>
          ${courier ? `
          <div class="fgroup"><div class="lbl">Кто получит</div>
            <div class="seg2">
              <button class="${co.who === 'other' ? 'on' : ''}" data-a="co" data-g="who" data-v="other">Другой человек</button>
              <button class="${co.who === 'me' ? 'on' : ''}" data-a="co" data-g="who" data-v="me">Я сам</button>
            </div>
            ${co.who === 'other' ? `
              <div class="row2">
                <label class="field"><span>Имя получателя</span><input class="input" data-f="co.rname" value="${esc(co.rname)}" placeholder="Анна"></label>
                <label class="field"><span>Телефон получателя</span><input class="input" data-f="co.rphone" value="${esc(co.rphone)}" placeholder="+7 900 000-00-00" type="tel" inputmode="tel"></label>
              </div>
              ${sw('anon', 'Анонимно', 'Не говорить получателю, от кого букет')}
              ${sw('askAddr', 'Уточнить адрес у получателя', 'Курьер сам позвонит и договорится о времени')}` : ''}
            ${co.who === 'me' || !co.askAddr ? `
              <div class="row2" style="grid-template-columns:2fr 1fr">
                <label class="field"><span>Адрес</span><input class="input" data-f="co.addr" value="${esc(co.addr)}" placeholder="ул. Тверская, 12"></label>
                <label class="field"><span>Кв. / офис</span><input class="input" data-f="co.flat" value="${esc(co.flat)}" placeholder="45"></label>
              </div>` : ''}
          </div>` : ''}
          <div class="fgroup"><div class="lbl">Открытка</div>
            ${sw('cardOn', 'Добавить открытку — бесплатно', 'Напишем ваш текст от руки')}
            ${co.cardOn ? `<textarea class="input" data-f="co.card" placeholder="Например: С днём рождения! Пусть этот год будет самым счастливым">${esc(co.card)}</textarea>` : ''}
          </div>
          <div class="fgroup"><div class="lbl">Ваши контакты</div>
            <div class="row2">
              <label class="field"><span>Имя</span><input class="input" data-f="co.name" value="${esc(co.name)}" placeholder="Как к вам обращаться" autocomplete="name"></label>
              <label class="field"><span>Телефон</span><input class="input" data-f="co.phone" value="${esc(co.phone)}" placeholder="+7 900 000-00-00" type="tel" inputmode="tel" autocomplete="tel"></label>
            </div>
          </div>
          <div class="fgroup"><div class="lbl">Оплата</div>
            ${opt('pay', 'transfer', 'Переводом после подтверждения', 'Флорист пришлёт ссылку на оплату по СБП')}
            ${courier ? '' : opt('pay', 'cash', 'При получении', 'Картой или наличными в салоне')}
            ${opt('pay', 'card', 'Онлайн — картой или СБП', 'Можно подключить вторым этапом', '', true)}
          </div>
          <div class="fgroup"><div class="lbl">Пожелания флористу</div>
            <textarea class="input" data-f="co.comment" placeholder="Например: без лилий, в светлой упаковке">${esc(co.comment)}</textarea>
          </div>
        </div>`,
      bottom: `<div class="buybar"><div class="sum"><small>К оплате</small><b>${fmt(sub + fee)}</b></div><button class="btn primary grow" data-a="place">Подтвердить заказ</button></div>`
    };
  };

  V.success = ({ id }) => {
    const o = S.orders.find((x) => x.id === id);
    if (!o) return V.catalog();
    const d = o.delivery;
    const lines = o.items.map((i) => `${esc(i.name)}${i.label ? ' · ' + esc(i.label) : ''}${i.qty > 1 ? ' × ' + i.qty : ''}`).join('<br>');
    return {
      noTabs: true,
      html: `
        <div class="success fade-in">
          <div class="check">${I.check}</div>
          <h2>Заказ №${o.num} оформлен</h2>
          <p>Букет зарезервирован за вами. Флорист подтвердит заказ, а перед отправкой пришлёт фото букета.</p>
          <div class="tg-msg">
            <div class="from"><img src="assets/img/logo.svg" alt="">${esc(SHOP.has ? SHOP.name + ' Bot' : 'Бот магазина')}</div>
            ✅ <b>Заказ №${o.num} принят!</b><br><br>${lines}<br><br>Итого: <b>${fmt(o.total)}</b><br>${esc(deliveryText(d))}${d.type === 'courier' ? `<br>${addrText(d)}` : ''}${d.recipient ? `<br>Получатель: ${esc(d.recipient.name)}${d.anon ? ' (анонимно)' : ''}` : ''}${d.card ? `<br>Открытка: «${esc(d.card)}»` : ''}<br><br>📷 Перед отправкой пришлём фото букета.
            <div class="time">${hhmm(o.createdAt)}</div>
          </div>
          <div class="caption">Так клиент получает уведомление в Telegram</div>
        </div>`,
      bottom: `
        <div class="buybar" style="flex-direction:column;align-items:stretch;gap:8px">
          <button class="btn primary block" data-a="toSeller" data-t="sorders">Посмотреть заказ глазами продавца →</button>
          <button class="btn ghost block" data-a="done">Продолжить покупки</button>
        </div>`
    };
  };

  V.orders = () => {
    const mine = S.orders.filter((o) => o.mine).sort((a, b) => b.createdAt - a.createdAt);
    return {
      html: `
        <div class="hdr"><div class="grow"><h1>Мои заказы</h1><div class="sub">Статусы обновляются автоматически</div></div></div>
        ${mine.length ? hintHTML('c2', 'Переключитесь на <b>«Продавец»</b> и проведите заказ по статусам — здесь появится фото букета, а клиенту придёт сообщение от бота.') : ''}
        ${mine.length ? mine.map((o) => orderCard(o, false)).join('')
          : `<div class="empty" style="padding-bottom:20px"><div class="ico">${I.box}</div><b>Заказов пока нет</b>Оформите первый заказ — он появится здесь со статусом</div>`}
        <div class="section-t"><h3>Важные даты</h3><span>бот напомнит заранее</span></div>
        ${S.dates.length ? `<div class="list">${S.dates.map((x, i) => `
          <div class="li"><div class="date-ic">${I.cal}</div><div class="m"><b>${esc(x.who)}</b><span>${new Date(x.date + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} · напомним за 3 дня</span></div><button class="x-btn" data-a="deldate" data-id="${i}" aria-label="Удалить">${I.x}</button></div>`).join('')}</div>` : `
          <div class="notice"><div class="ic">${I.bell}</div><div><b>Не пропустите праздник</b><span>Добавьте дни рождения и годовщины близких — бот напомнит за 3 дня и предложит букет.</span></div></div>`}
        <div class="pad" style="margin-top:12px"><button class="btn ghost block" data-a="newdate">${I.plus} Добавить дату</button></div>`
    };
  };

  V.datef = () => {
    if (!ui.dt) ui.dt = { who: '', date: isoDay(30) };
    return {
      noTabs: true,
      html: `
        <div class="hdr">${IN_TG ? '' : `<button class="back-btn" data-a="back">${I.back}</button>`}<div class="grow"><h1>Важная дата</h1><div class="sub">Бот напомнит за 3 дня</div></div></div>
        <div class="form">
          <div class="fgroup"><div class="lbl">Повод</div>
            <div class="chips" style="padding:0 0 10px;flex-wrap:wrap">${['День рождения мамы', 'Годовщина', 'День рождения жены', '8 Марта'].map((t) => `<button class="chip sm ${ui.dt.who === t ? 'on' : ''}" data-a="dtwho" data-id="${t}">${t}</button>`).join('')}</div>
            <label class="field"><span>Или своими словами</span><input class="input" data-f="dt.who" value="${esc(ui.dt.who)}" placeholder="День рождения Ани"></label>
            <label class="field"><span>Дата</span><input class="input" type="date" data-f="dt.date" value="${esc(ui.dt.date)}"></label>
          </div>
          <div class="tg-msg" style="margin:0">
            <div class="from"><img src="assets/img/logo.svg" alt="">${esc(SHOP.has ? SHOP.name + ' Bot' : 'Бот магазина')}</div>
            🔔 Через 3 дня — <b>${esc(ui.dt.who || 'ваша дата')}</b>. Подобрать букет и доставить к нужному часу?
            <div class="time">пример напоминания</div>
          </div>
        </div>`,
      bottom: `<div class="buybar"><button class="btn primary grow" data-a="savedate">Сохранить</button></div>`
    };
  };

  function orderCard(o, seller) {
    const idx = STEPS.indexOf(o.status);
    const fresh = seller && o.status === 'new' && Date.now() - o.createdAt < 10 * M;
    const d = o.delivery;
    const nextLabel = { new: 'Принять в работу', assembling: isCourier(o) ? 'Фото клиенту и в путь' : 'Фото клиенту · готов', ready: isCourier(o) ? 'Доставлен' : 'Выдан' }[o.status];
    return `
      <div class="order ${fresh ? 'fresh' : ''}">
        <div class="top"><div><b>Заказ №${o.num}</b><small>${ago(o.createdAt)} · ${hhmm(o.createdAt)}</small></div><span class="pill ${statusCls[o.status]}">${statusLabel(o)}</span></div>
        ${o.status !== 'cancelled' ? `<div class="timeline">${STEPS.map((s, i) => `<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>` : ''}
        <div class="when">${I.cal}<span>${esc(whenText(d))}</span><em>${d.type === 'courier' ? 'курьер' : 'самовывоз'}</em></div>
        <div class="thumbs">${o.items.map((i) => `<img src="${IMG(i.img)}" alt="">`).join('')}</div>
        <div class="lines">${o.items.map((i) => `<div><span>${esc(i.name)}${i.label ? ' · ' + esc(i.label) : ''}${i.qty > 1 ? ' × ' + i.qty : ''}</span><span>${fmt(i.price * i.qty)}</span></div>`).join('')}${o.fee ? `<div><span>Доставка</span><span>${fmt(o.fee)}</span></div>` : ''}</div>
        ${!seller && o.photo ? `
          <div class="photo-box"><img src="${IMG(o.items[0].img)}" alt=""><div><b>${I.camera} Фото вашего букета</b><span>Флорист прислал его перед отправкой</span></div></div>` : ''}
        ${seller ? `
          <div class="cust">
            <div><b>${esc(o.customer.name)}</b> · ${esc(o.customer.phone)}</div>
            ${d.recipient ? `<div>Получатель: <b>${esc(d.recipient.name)}</b> · ${esc(d.recipient.phone)}${d.anon ? ' · <span class="tagx">анонимно</span>' : ''}</div>` : ''}
            <div>${d.type === 'courier' ? addrText(d) : 'Самовывоз · ' + PICKUP[d.type]}</div>
            ${d.card ? `<div>✉️ Открытка: «${esc(d.card)}»</div>` : ''}
            <div>Оплата: ${{ cash: 'при получении', transfer: 'переводом по СБП', card: 'онлайн' }[o.pay]}</div>
            ${o.comment ? `<div>💬 ${esc(o.comment)}</div>` : ''}
            ${o.photo ? `<div style="color:var(--ok)">📷 Фото букета отправлено клиенту</div>` : ''}
          </div>` : ''}
        <div class="foot"><span style="color:var(--muted);font-size:13px">${seller ? '' : esc(d.type === 'courier' ? 'Курьер' : 'Самовывоз · ' + PICKUP[d.type])}</span><b>${fmt(o.total)}</b></div>
        ${seller && idx >= 0 && idx < 3 ? `
          <div class="acts">
            <button class="btn primary sm grow" data-a="advance" data-id="${o.id}">${o.status === 'assembling' ? I.camera : ''}${nextLabel}</button>
            <button class="btn ghost sm" data-a="msg" data-id="${o.id}">${I.chat}</button>
            ${o.status === 'new' ? `<button class="btn danger sm" data-a="cancel" data-id="${o.id}">${I.x}</button>` : ''}
          </div>` : ''}
      </div>`;
  }

  /* ================= Seller views ================= */
  V.dash = () => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todays = S.orders.filter((o) => o.createdAt >= today.getTime() && o.status !== 'cancelled');
    const rev = todays.reduce((s, o) => s + o.total, 0);
    const forToday = S.orders.filter((o) => o.delivery.date === isoDay(0) && !['done', 'cancelled'].includes(o.status));
    const low = S.products.filter((p) => p.visible && stock(p) > 0 && stock(p) <= 1);
    const out = S.products.filter((p) => p.visible && stock(p) === 0);
    const news = S.orders.filter((o) => o.status === 'new').sort((a, b) => b.createdAt - a.createdAt);
    const bySlot = SLOTS.map((_, i) => forToday.filter((o) => o.delivery.slot === i).length);
    const base = [1, 2, 3, 2, 1];
    const load = bySlot.map((v, i) => v + base[i]);
    const max = Math.max(...load);
    return {
      html: `
        <div class="hdr"><div class="logo-mark"><img src="assets/img/logo.svg" alt=""></div><div class="grow"><h1>Панель магазина</h1><div class="sub">${new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</div></div></div>
        ${hintHTML('s1', '<b>Попробуйте:</b> откройте «Букет дня» во вкладке «Товары» и поставьте остаток 0 — пост в канале удалится сам. Вкладка «Канал» покажет как.')}
        <div class="kpis">
          <button class="kpi accent" data-a="tab" data-t="sorders" style="text-align:left"><small>Новые заказы</small><b>${news.length}</b><div class="d">ждут подтверждения →</div></button>
          <div class="kpi"><small>Выручка сегодня</small><b>${fmt(rev)}</b><div class="d">${todays.length} ${plural(todays.length, 'заказ', 'заказа', 'заказов')}</div></div>
          <div class="kpi"><small>К выдаче сегодня</small><b>${forToday.length}</b><div class="d" style="color:var(--muted)">доставки и самовывоз</div></div>
          <div class="kpi"><small>Напоминания о датах</small><b>${23 + S.dates.length}</b><div class="d" style="color:var(--muted)">клиенты ждут повод</div></div>
        </div>
        <div class="section-t"><h3>Загрузка по интервалам</h3><span>сегодня</span></div>
        <div class="pad"><div class="kpi" style="padding-bottom:10px">
          <div class="bars">${load.map((v, i) => `<i class="${bySlot[i] ? 'on' : ''}" style="height:${(v / max) * 100}%"></i>`).join('')}</div>
          <div class="bars-l">${SLOTS.map(([a]) => `<span>${a}:00</span>`).join('')}</div>
        </div></div>
        ${news.length ? `<div class="section-t"><h3>Ждут подтверждения</h3><span>${news.length}</span></div>${news.slice(0, 2).map((o) => orderCard(o, true)).join('')}` : ''}
        ${low.length || out.length ? `
          <div class="section-t"><h3>Заканчивается</h3><span>${low.length + out.length}</span></div>
          <div class="list">${[...out, ...low].slice(0, 5).map((p) => prodRow(p)).join('')}</div>` : ''}
        <div class="section-t"><h3>Уведомления</h3></div>
        <div class="notice"><div class="ic">${I.bell}</div><div><b>Заказы приходят в Telegram</b><span>Бот сразу присылает заказ в чат флористов: букет, дата и интервал, адрес, получатель и текст открытки. Переписывать ничего не нужно.</span></div></div>
        <div class="notice" style="margin-top:10px"><div class="ic">${I.flower}</div><div><b>${S.waitlist} ${plural(S.waitlist, 'человек ждёт', 'человека ждут', 'человек ждут')} пионы</b><span>Когда добавите их в остаток, бот сам напишет каждому.</span></div></div>`
    };
  };

  function prodRow(p) {
    const st = stock(p);
    const pr = fromPrice(p);
    const pill = !p.visible ? '<span class="pill muted">скрыт</span>' : st === 0 ? '<span class="pill danger">нет</span>' : st <= 1 ? '<span class="pill warn">мало</span>' : '<span class="pill ok">есть</span>';
    return `
      <button class="li" data-a="edit" data-id="${p.id}">
        <img src="${IMG(p.img[0])}" alt="">
        <div class="m">
          <b>${esc(p.name)}</b>
          <span>${esc(catName(p.cat))} · ${pr.from ? 'от ' : ''}${fmt(pr.price)}</span>
          <div class="szmini">${p.sizes.map((x) => `<i class="${x.q ? '' : 'z'}">${single(p) ? 'остаток' : esc(x.s)}${x.q ? ' · ' + x.q : ''}</i>`).join('')}</div>
        </div>
        ${pill}
      </button>`;
  }

  V.sorders = () => {
    const f = ui.ofilter;
    const groups = { new: ['new'], work: ['assembling', 'ready'], done: ['done', 'cancelled'], all: null };
    const list = S.orders.filter((o) => !groups[f] || groups[f].includes(o.status)).sort((a, b) => b.createdAt - a.createdAt);
    const cnt = (k) => S.orders.filter((o) => !groups[k] || groups[k].includes(o.status)).length;
    const chip = (k, l) => `<button class="chip sm ${f === k ? 'on' : ''}" data-a="ofilter" data-id="${k}">${l} · ${cnt(k)}</button>`;
    return {
      html: `
        <div class="hdr"><div class="grow"><h1>Заказы</h1><div class="sub">Дата, интервал, получатель и открытка — в карточке</div></div></div>
        <div class="chips">${chip('new', 'Новые')}${chip('work', 'В работе')}${chip('done', 'Завершённые')}${chip('all', 'Все')}</div>
        ${list.length ? list.map((o) => orderCard(o, true)).join('') : `<div class="empty"><div class="ico">${I.box}</div><b>Здесь пусто</b>Новые заказы появятся автоматически</div>`}`
    };
  };

  V.sproducts = () => ({
    html: `
      <div class="hdr"><div class="grow"><h1>Товары</h1><div class="sub">${S.products.length} позиций · остатки и цены по вариантам</div></div><button class="icon-btn" style="background:var(--accent)" data-a="newp" aria-label="Добавить товар">${I.plus}</button></div>
      <label class="search">${I.search}<input id="pq" type="search" placeholder="Найти букет" value="${esc(ui.pq)}" autocomplete="off"></label>
      <div class="chips">${[['all', 'Все'], ['in', 'В наличии'], ['low', 'Последние'], ['out', 'Нет в наличии']].map(([k, l]) => `<button class="chip sm ${ui.pfilter === k ? 'on' : ''}" data-a="pfilter" data-id="${k}">${l}</button>`).join('')}</div>
      <div id="plist">${plistHTML()}</div>`
  });
  function plistHTML() {
    const q = ui.pq.trim().toLowerCase();
    const list = S.products.filter((p) => {
      const st = stock(p);
      if (q && !(p.name + ' ' + (p.brand || '')).toLowerCase().includes(q)) return false;
      if (ui.pfilter === 'in') return st > 0;
      if (ui.pfilter === 'low') return st === 1;
      if (ui.pfilter === 'out') return st === 0;
      return true;
    });
    return list.length ? `<div class="list">${list.map(prodRow).join('')}</div>` : `<div class="empty"><b>Ничего не найдено</b></div>`;
  }

  V.editor = ({ id }) => {
    if (!ui.draft || ui.draft._for !== (id || 'new')) {
      const base = id ? clone(prod(id)) : { id: null, post: null, cat: 'author', brand: '', name: '', sizes: [{ s: 'S', q: 2, p: 3990 }, { s: 'M', q: 1, p: 5490 }], img: [], desc: '', comp: '', visible: true, sync: true };
      base._for = id || 'new';
      ui.draft = base;
    }
    const d = ui.draft;
    return {
      noTabs: true,
      html: `
        <div class="hdr">${IN_TG ? '' : `<button class="back-btn" data-a="back">${I.back}</button>`}<div class="grow"><h1>${id ? 'Редактирование' : 'Новый букет'}</h1><div class="sub">${id ? 'Публикация №' + d.post + ' в канале' : 'Опубликуется в канал автоматически'}</div></div>
          ${id ? `<button class="icon-btn" data-a="delp" aria-label="Удалить">${I.trash}</button>` : ''}</div>
        <div class="form">
          <div class="fgroup"><div class="lbl">Фото</div>
            <div class="photos">
              ${d.img.map((im) => `<img src="${IMG(im)}" alt="">`).join('')}
              <label class="add"><span>${I.image}Добавить</span><input type="file" accept="image/*" data-upload></label>
            </div>
          </div>
          <div class="fgroup"><div class="lbl">Основное</div>
            <label class="field"><span>Название</span><input class="input" data-f="draft.name" value="${esc(d.name)}" placeholder="Букет «Пудровый»"></label>
            <div class="row2">
              <label class="field"><span>Подпись</span><input class="input" data-f="draft.brand" value="${esc(d.brand)}" placeholder="Авторский"></label>
              <label class="field"><span>Категория</span><select class="input" data-f="draft.cat">${CATS.filter((c) => c.id !== 'all').map((c) => `<option value="${c.id}" ${d.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
            </div>
            <label class="field"><span>Состав</span><input class="input" data-f="draft.comp" value="${esc(d.comp || '')}" placeholder="Роза, эустома, эвкалипт"></label>
          </div>
          <div class="fgroup"><div class="lbl">Варианты, цены и остатки</div>
            <div class="size-rows">${d.sizes.map((x, i) => `
              <div class="size-row var">
                <b>${esc(x.s)}</b>
                <label class="pin"><input class="input" data-vp="${i}" value="${x.p ?? ''}" inputmode="numeric"><span>₽</span></label>
                <span class="st ${x.q ? '' : 'z'}">${x.q ? '' : 'нет'}</span>
                <div class="stepper"><button data-a="sq" data-s="${esc(x.s)}" data-d="-1" ${x.q ? '' : 'disabled'}>−</button><span>${x.q}</span><button data-a="sq" data-s="${esc(x.s)}" data-d="1">+</button></div>
              </div>`).join('')}
            </div>
            <div class="calc" style="color:var(--muted);margin-top:8px">Остаток — сколько букетов можете собрать сегодня. Ноль — вариант исчезает из приложения и поста.</div>
            <div class="add-size"><input class="input" id="newsize" placeholder="Вариант, напр. L или 35 шт"><input class="input" id="newprice" placeholder="Цена" inputmode="numeric" style="max-width:100px"><button class="btn ghost sm" data-a="addsize">${I.plus}</button></div>
          </div>
          <div class="fgroup"><div class="lbl">Публикация</div>
            <button class="toggle-row" style="width:100%;text-align:left" data-a="dtoggle" data-k="visible"><span class="t"><b>Показывать в приложении</b><span>Букет виден покупателям в каталоге</span></span><span class="switch ${d.visible ? 'on' : ''}"></span></button>
            <button class="toggle-row" style="width:100%;text-align:left" data-a="dtoggle" data-k="sync"><span class="t"><b>Синхронизировать пост в канале</b><span>Цены и остаток в посте обновляются сами, пост удаляется, когда букет раскупили</span></span><span class="switch ${d.sync ? 'on' : ''}"></span></button>
          </div>
          <div class="fgroup"><div class="lbl">Так пост будет выглядеть в канале</div>
            <div class="tgfeed" style="margin:0"><div id="post-preview">${draftPreview()}</div></div>
          </div>
        </div>`,
      bottom: `<div class="buybar"><button class="btn primary grow" data-a="savep">${id ? 'Сохранить и обновить пост' : 'Опубликовать'}</button></div>`
    };
  };
  function draftPreview() {
    const d = ui.draft;
    const fake = { ...d, name: d.name || 'Название букета', img: d.img.length ? d.img : ['f08_0'], post: d.post || S.nextPost };
    const html = postHTML(fake, { forceFull: true }).replace('<button class="kb"', '<button class="kb" data-a="noop"');
    return d.img.length ? html : html.replace(/<img class="pimg"[^>]*>/, `<div class="pimg" style="display:grid;place-items:center;background:#22303f;color:#7f91a4;font-size:13px">Добавьте фото</div>`);
  }

  V.promo = () => {
    const pr = S.promo;
    const on = promoOn();
    const n = S.products.filter((p) => pr.cat === 'all' || pr.cat === p.cat).length;
    return {
      html: `
        <div class="hdr"><div class="grow"><h1>Акции</h1><div class="sub">Скидка применяется ко всем ценам автоматически</div></div>${on ? '<span class="pill ok">идёт</span>' : ''}</div>
        <div class="chips-label">Превью баннера в приложении</div>
        ${bannerHTML(true)}
        <div class="form">
          <div class="fgroup"><div class="lbl">Параметры</div>
            <label class="field"><span>Название акции</span><input class="input" data-f="promo.title" value="${esc(pr.title)}" ${on ? 'disabled' : ''}></label>
            <div class="range-wrap">
              <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="color:var(--muted);font-size:13px">Скидка</span><span class="v" id="pv">−${pr.percent}%</span></div>
              <input type="range" min="5" max="50" step="5" value="${pr.percent}" data-f="promo.percent" data-num ${on ? 'disabled' : ''}>
            </div>
          </div>
          <div class="fgroup"><div class="lbl">На что</div>
            <div class="chips" style="padding:0;flex-wrap:wrap">${CATS.map((c) => `<button class="chip sm ${pr.cat === c.id ? 'on' : ''}" data-a="pcat" data-id="${c.id}" ${on ? 'disabled' : ''}>${c.id === 'all' ? 'Весь каталог' : c.name}</button>`).join('')}</div>
            <div class="calc" style="margin-top:8px;color:var(--muted)">Применится к ${n} ${plural(n, 'позиции', 'позициям', 'позициям')}</div>
          </div>
          <div class="fgroup"><div class="lbl">Длительность</div>
            <div class="chips" style="padding:0">${[[24, '24 часа'], [72, '3 дня'], [168, 'Неделя']].map(([h, l]) => `<button class="chip sm ${pr.hours === h ? 'on' : ''}" data-a="phours" data-id="${h}" ${on ? 'disabled' : ''}>${l}</button>`).join('')}</div>
          </div>
          <div class="notice" style="margin:0 0 18px"><div class="ic">${I.send}</div><div><b>Анонс в канал — автоматически</b><span>При запуске в канал уйдёт пост об акции, а в приложении появится баннер с таймером. По окончании цены вернутся сами.</span></div></div>
        </div>`,
      bottom: `<div class="buybar">${on
        ? `<button class="btn danger grow" data-a="pstop">Остановить акцию</button>`
        : `<button class="btn primary grow" data-a="pstart">${I.spark} Запустить акцию</button>`}</div>`
    };
  };

  V.channel = () => {
    const posts = [...S.products].sort((a, b) => b.post - a.post).slice(0, 14);
    const html = `
      <div class="hdr"><div class="grow"><h1>Канал</h1><div class="sub">Посты синхронизируются с остатками автоматически</div></div></div>
      ${hintHTML('s2', 'Здесь видно, как выглядят посты в канале. Измените цену или остаток — пост обновится. Букет раскупили — пост удалится сам.')}
      <div class="section-t" style="padding-top:6px"><h3>Журнал синхронизации</h3><span>последние</span></div>
      <div class="log">${S.log.slice(0, 5).map((e) => `<div class="e"><time>${hhmm(e.t)}</time><span>${e.h}</span></div>`).join('')}</div>
      <div class="section-t"><h3>Лента канала</h3><span>${SHOP.has ? 'канал магазина' : '9,8 тыс. подписчиков'}</span></div>
      <div class="tgfeed">
        <div class="tgch-head"><img src="assets/img/logo.svg" alt=""><div><b>${esc(SHOP.title.toUpperCase())}</b><span>${SHOP.has ? 'канал магазина' : '9 800 подписчиков'}</span></div></div>
        ${posts.map((p) => postHTML(p)).join('')}
      </div>`;
    setTimeout(() => { ui.flash = null; }, 0);
    return { html };
  };

  /* ================= Render ================= */
  const TABS = {
    client: [['catalog', 'Каталог', I.home], ['favs', 'Избранное', I.heart], ['cart', 'Корзина', I.bag], ['orders', 'Заказы', I.box]],
    seller: [['dash', 'Сводка', I.chart], ['sorders', 'Заказы', I.box], ['sproducts', 'Товары', I.tag], ['promo', 'Акции', I.percent], ['channel', 'Канал', I.send]]
  };

  function render() {
    const cur = current();
    const out = V[cur.v](cur);
    const key = keyOf(cur);
    const screen = $('#screen');
    const changedView = key !== ui.lastKey;
    screen.innerHTML = `<div class="${changedView ? 'fade-in' : ''}">${out.html}</div>`;
    screen.classList.toggle('no-tabs', !!out.noTabs);
    const aboveTabs = !!out.bottom && !out.noTabs;
    screen.classList.toggle('with-bar', aboveTabs);
    $('#bottom').classList.toggle('above-tabs', aboveTabs);
    $('#bottom').innerHTML = out.bottom || '';

    const tabbar = $('#tabbar');
    tabbar.classList.toggle('hidden', !!out.noTabs);
    const active = ui.role === 'client' ? ui.ctab : ui.stab;
    tabbar.innerHTML = TABS[ui.role].map(([t, l, ic]) => {
      const b = t === 'cart' ? cartCount() : t === 'sorders' ? newOrders() : 0;
      return `<button class="${t === active ? 'on' : ''}" data-a="tab" data-t="${t}">${ic}<span>${l}</span>${b ? `<span class="badge">${b}</span>` : ''}</button>`;
    }).join('');

    $('#seg').classList.toggle('right', ui.role === 'seller');
    $('#seg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.r === ui.role));

    screen.scrollTop = changedView ? (ui.scroll[key] || 0) : (ui.scroll.__same ?? screen.scrollTop);
    ui.lastKey = key;
    delete ui.scroll.__same;

    if (IN_TG) {
      try { if (ui.stack.length) tg.BackButton.show(); else tg.BackButton.hide(); } catch (e) { /* noop */ }
    }
    tickTimers();
    const fl = screen.querySelector('.flash');
    if (fl && changedView) setTimeout(() => fl.parentElement.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
  }
  function rerender() { ui.scroll.__same = $('#screen').scrollTop; render(); }

  function tickTimers() {
    document.querySelectorAll('[data-timer]').forEach((el) => {
      const left = Math.max(0, +el.dataset.timer - Date.now());
      const d = Math.floor(left / 86400000), h = Math.floor((left % 86400000) / H), m = Math.floor((left % H) / M), s = Math.floor((left % M) / 1000);
      const p = (n) => String(n).padStart(2, '0');
      el.innerHTML = `${d ? `<span>${d} д</span>` : ''}<span>${p(h)} ч</span><span>${p(m)} м</span><span>${p(s)} с</span>`;
    });
    if (S.promo.active && S.promo.endsAt <= Date.now()) { S.promo.active = false; save(); }
  }
  setInterval(tickTimers, 1000);

  // sync log after a variant's stock changed (prev → next quantity)
  function logStock(p, s, prevQ, nextQ, prevTotal) {
    if (!p.sync || prevQ === nextQ || p.cat === 'extra') return;
    if (stock(p) === 0 && prevTotal > 0) addLog(`Букет закончился — пост ${qn(p.name)} удалён из канала`);
    else if (single(p)) addLog(`Остаток изменён — в посте ${qn(p.name)} теперь «Осталось: ${stock(p)}»`);
    else if (nextQ === 0) addLog(`Вариант <b>${esc(s)}</b> закончился — пост ${qn(p.name)} обновлён`);
    else if (prevQ === 0) addLog(`Вариант <b>${esc(s)}</b> снова в наличии — пост ${qn(p.name)} обновлён`);
  }

  function addToCart(p, s) {
    const v = p.sizes.find((x) => x.s === s);
    const line = S.cart.find((c) => c.pid === p.id && c.size === s);
    const inCart = line ? line.qty : 0;
    if (!v || v.q <= inCart) { haptic('error'); toast('Больше нет в наличии', 'Все доступные уже в вашей корзине', I.info); return false; }
    if (line) line.qty += 1; else S.cart.push({ pid: p.id, size: s, qty: 1 });
    save(); haptic('success');
    toast('Добавлено в корзину', `${esc(p.name)}${varLabel(p, s) ? ' · ' + esc(s) : ''}`, '', IMG(p.img[0]));
    return true;
  }

  /* ================= Actions ================= */
  const A = {
    tab: (d) => setTab(d.t),
    role: (d) => setRole(d.r),
    back: () => back(),
    noop: () => {},
    hint: (d) => { S.hints[d.id] = 1; save(); rerender(); },
    cat: (d) => { ui.cat = d.id; rerender(); },
    budget: (d) => { ui.budget = !d.id ? null : d.id === 'max' ? 'max' : +d.id; haptic('light'); rerender(); },
    open: (d) => push({ v: 'product', id: d.id }),
    fav: (d) => {
      const i = S.favs.indexOf(d.id);
      if (i >= 0) S.favs.splice(i, 1); else { S.favs.push(d.id); haptic('light'); }
      save(); rerender();
    },
    pick: (d) => { ui.sel[d.id] = d.s; haptic('light'); rerender(); },
    notify: () => { S.waitlist += 1; save(); haptic('success'); toast('Готово', 'Бот напишет вам в Telegram, когда букет появится', I.bell); },
    add: (d) => { if (addToCart(prod(d.id), ui.sel[d.id])) rerender(); },
    addx: (d) => { const p = prod(d.id); if (addToCart(p, p.sizes[0].s)) rerender(); },
    cq: (d) => {
      const [pid, size] = d.k.split('|');
      const line = S.cart.find((c) => c.pid === pid && c.size === size);
      if (!line) return;
      line.qty += +d.d;
      if (line.qty <= 0) S.cart = S.cart.filter((c) => c !== line);
      save(); rerender();
    },
    cdel: (d) => { const [pid, size] = d.k.split('|'); S.cart = S.cart.filter((c) => !(c.pid === pid && c.size === size)); save(); rerender(); },
    checkout: () => push({ v: 'checkout' }),
    co: (d) => { ui.co[d.g] = d.v; haptic('light'); rerender(); },
    cotoggle: (d) => { ui.co[d.k] = !ui.co[d.k]; haptic('light'); rerender(); },
    slot: (d) => { ui.co.slot = +d.id; haptic('light'); rerender(); },
    place: () => {
      const co = ui.co;
      const digits = (s) => (s || '').replace(/\D/g, '');
      const courier = co.del === 'courier';
      const other = courier && co.who === 'other';
      if (co.slot === null) { haptic('error'); toast('Выберите интервал', courier ? 'Когда привезти букет' : 'Когда заберёте букет', I.cal); return; }
      if (other && !co.rname.trim()) { haptic('error'); toast('Укажите имя получателя', '', I.info); return; }
      if (other && digits(co.rphone).length < 10) { haptic('error'); toast('Проверьте телефон получателя', 'Курьер позвонит перед доставкой', I.info); return; }
      if (courier && !(other && co.askAddr) && !co.addr.trim()) { haptic('error'); toast('Укажите адрес доставки', 'Или включите «Уточнить адрес у получателя»', I.pin); return; }
      if (!co.name.trim()) { haptic('error'); toast('Укажите ваше имя', '', I.info); return; }
      if (digits(co.phone).length < 10) { haptic('error'); toast('Проверьте ваш телефон', 'Нужен для связи с флористом', I.info); return; }
      const date = co.day === 'today' ? isoDay(0) : co.day === 'tomorrow' ? isoDay(1) : (co.date || isoDay(2));
      const items = [];
      for (const c of S.cart) {
        const p = prod(c.pid); if (!p) continue;
        const v = p.sizes.find((x) => x.s === c.size); if (!v || v.q <= 0) continue;
        const qty = Math.min(c.qty, v.q);
        const prevQ = v.q, prevTotal = stock(p);
        v.q -= qty;
        items.push({ pid: p.id, size: c.size, label: varLabel(p, c.size), qty, price: vprice(p, v).price, name: p.name, img: p.img[0] });
        logStock(p, c.size, prevQ, v.q, prevTotal);
      }
      if (!items.length) { toast('Букеты закончились', 'Пока вы оформляли, их уже купили', I.info); S.cart = []; save(); rerender(); return; }
      const sub = items.reduce((s, i) => s + i.price * i.qty, 0);
      const fee = courier && sub < FREE_FROM ? FEE : 0;
      const num = S.nextNum++;
      const o = {
        id: 'o' + num, num, createdAt: Date.now(), status: 'new', mine: true,
        customer: { name: co.name.trim(), phone: co.phone.trim() },
        delivery: {
          type: co.del, date, slot: co.slot,
          addr: courier ? [co.addr.trim(), co.flat.trim() ? 'кв. ' + co.flat.trim() : ''].filter(Boolean).join(', ') : '',
          recipient: other ? { name: co.rname.trim(), phone: co.rphone.trim() } : null,
          anon: other && co.anon, askAddr: other && co.askAddr,
          card: co.cardOn ? co.card.trim() : ''
        },
        pay: co.pay, comment: co.comment.trim(), items, sub, fee, total: sub + fee, photo: false
      };
      S.orders.push(o);
      S.cart = [];
      ui.co = null;
      save();
      haptic('success');
      ui.stack = [{ v: 'success', id: o.id }];
      render();
      setTimeout(() => toast(`Флористам: новый заказ №${num}`, `${fmt(o.total)} · ${esc(whenText(o.delivery))}`, '', 'assets/img/logo.svg'), 1600);
    },
    done: () => { ui.stack = []; ui.ctab = 'catalog'; render(); },
    toSeller: (d) => setRole('seller', d.t),
    fromChannel: (d) => { setRole('client', 'catalog'); push({ v: 'product', id: d.id }); },
    newdate: () => { ui.dt = null; push({ v: 'datef' }); },
    dtwho: (d) => { ui.dt.who = d.id; rerender(); },
    savedate: () => {
      if (!ui.dt.who.trim()) { haptic('error'); toast('Укажите повод', '', I.info); return; }
      if (!ui.dt.date) { haptic('error'); toast('Укажите дату', '', I.cal); return; }
      S.dates.push({ who: ui.dt.who.trim(), date: ui.dt.date });
      save(); haptic('success'); ui.dt = null;
      toast('Дата сохранена', 'Бот напомнит за 3 дня и предложит букет', I.bell);
      back();
    },
    deldate: (d) => { S.dates.splice(+d.id, 1); save(); rerender(); },

    // seller
    ofilter: (d) => { ui.ofilter = d.id; rerender(); },
    pfilter: (d) => { ui.pfilter = d.id; rerender(); },
    advance: (d) => {
      const o = S.orders.find((x) => x.id === d.id);
      const i = STEPS.indexOf(o.status);
      if (i < 0 || i >= 3) return;
      o.status = STEPS[i + 1];
      if (o.status === 'ready') o.photo = true;
      save(); haptic('success');
      if (o.status === 'ready') toast(`Заказ №${o.num}: ${statusLabel(o).toLowerCase()}`, 'Клиент получил фото букета перед отправкой', I.camera);
      else toast(`Заказ №${o.num}: ${statusLabel(o).toLowerCase()}`, 'Клиент получил уведомление от бота', I.send);
      rerender();
    },
    cancel: (d) => {
      const o = S.orders.find((x) => x.id === d.id);
      o.status = 'cancelled';
      o.items.forEach((it) => { const p = prod(it.pid); const v = p && p.sizes.find((x) => x.s === it.size); if (v) v.q += it.qty; });
      addLog(`Заказ №${o.num} отменён — букеты вернулись в наличие и в пост`);
      save(); haptic('warning');
      toast(`Заказ №${o.num} отменён`, 'Букет вернулся в наличие, пост обновлён', I.reset);
      rerender();
    },
    msg: (d) => { const o = S.orders.find((x) => x.id === d.id); toast('Чат с клиентом', `Откроется диалог с ${esc(o.customer.name)} в Telegram`, I.chat); },
    edit: (d) => { ui.draft = null; push({ v: 'editor', id: d.id }); },
    newp: () => { ui.draft = null; push({ v: 'editor' }); },
    sq: (d) => {
      const x = ui.draft.sizes.find((z) => z.s === d.s);
      x.q = Math.max(0, x.q + +d.d);
      haptic('light'); rerender();
    },
    addsize: () => {
      const v = ($('#newsize').value || '').trim();
      const pr = parseInt(($('#newprice').value || '').replace(/\D/g, ''), 10);
      if (!v) return;
      if (!ui.draft.sizes.some((z) => z.s === v)) {
        const last = ui.draft.sizes[ui.draft.sizes.length - 1];
        ui.draft.sizes.push({ s: v, q: 1, p: pr || (last ? last.p : 0) });
      }
      rerender();
    },
    dtoggle: (d) => { ui.draft[d.k] = !ui.draft[d.k]; haptic('light'); rerender(); },
    savep: () => {
      const d = ui.draft;
      if (!d.name.trim()) { haptic('error'); toast('Укажите название', '', I.info); return; }
      if (d.sizes.some((x) => !x.p)) { haptic('error'); toast('Укажите цену каждого варианта', '', I.info); return; }
      if (!d.img.length) { haptic('error'); toast('Добавьте хотя бы одно фото', '', I.image); return; }
      const clean = { ...d }; delete clean._for;
      clean.brand = (clean.brand || '').trim();
      if (!d.id) {
        clean.id = 'n' + Date.now();
        clean.post = S.nextPost++;
        S.products.unshift(clean);
        addLog(`Опубликован пост ${qn(clean.name)}`);
        toast('Букет опубликован', 'Пост с кнопкой «Заказать» отправлен в канал', I.send);
      } else {
        const i = S.products.findIndex((p) => p.id === d.id);
        const prev = S.products[i];
        S.products[i] = clean;
        if (clean.sync) {
          const prevTotal = stock(prev);
          clean.sizes.forEach((v) => {
            const pv = prev.sizes.find((y) => y.s === v.s) || { q: 0 };
            if (pv.q !== v.q && !(stock(clean) === 0 && prevTotal === 0)) logStock(clean, v.s, pv.q, v.q, prevTotal);
          });
          if (clean.sizes.some((v) => { const pv = prev.sizes.find((y) => y.s === v.s); return pv && pv.p !== v.p; })) addLog(`Цена изменена — пост ${qn(clean.name)} обновлён`);
          S.log = S.log.filter((e, k, arr) => k === 0 || e.h !== arr[k - 1].h);
        }
        toast('Сохранено', clean.sync ? 'Пост в канале обновлён автоматически' : 'Изменения в приложении применены', I.check);
      }
      ui.flash = clean.id;
      ui.draft = null;
      save(); haptic('success');
      back();
    },
    delp: () => {
      const id = ui.draft.id;
      const p = prod(id);
      S.products = S.products.filter((x) => x.id !== id);
      S.cart = S.cart.filter((c) => c.pid !== id);
      addLog(`Букет удалён — пост ${qn(p.name)} удалён из канала`);
      ui.draft = null; save(); haptic('warning');
      toast('Букет удалён', 'Пост в канале тоже удалён', I.trash);
      back();
    },
    pcat: (d) => { S.promo.cat = d.id; save(); rerender(); },
    phours: (d) => { S.promo.hours = +d.id; save(); rerender(); },
    pstart: () => {
      S.promo.active = true;
      S.promo.endsAt = Date.now() + S.promo.hours * H;
      addLog(`Анонс акции «${esc(S.promo.title)} −${S.promo.percent}%» опубликован в канале`);
      save(); haptic('success');
      toast('Акция запущена', 'Цены пересчитаны, анонс ушёл в канал', I.spark);
      rerender();
    },
    pstop: () => { S.promo.active = false; save(); haptic('warning'); toast('Акция остановлена', 'Цены вернулись к обычным', I.reset); rerender(); },
    reset: () => {
      S = seed(); save();
      Object.assign(ui, { stack: [], cat: 'all', budget: null, q: '', pq: '', sel: {}, draft: null, co: null, dt: null, ctab: 'catalog', stab: 'dash' });
      haptic('medium'); render();
      toast('Демо сброшено', 'Все данные вернулись к исходным', I.reset);
    }
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (!el || el.disabled) return;
    const fn = A[el.dataset.a];
    if (fn) { e.preventDefault(); fn(el.dataset, el); }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'q') { ui.q = t.value; $('#pgrid').innerHTML = gridHTML(); return; }
    if (t.id === 'pq') { ui.pq = t.value; $('#plist').innerHTML = plistHTML(); return; }
    if (t.dataset.vp !== undefined && ui.draft) {
      const n = t.value.replace(/\D/g, '');
      ui.draft.sizes[+t.dataset.vp].p = n ? parseInt(n, 10) : null;
      const pp = $('#post-preview'); if (pp) pp.innerHTML = draftPreview();
      return;
    }
    const f = t.dataset.f;
    if (!f) return;
    const [obj, key] = f.split('.');
    const target = obj === 'co' ? ui.co : obj === 'draft' ? ui.draft : obj === 'promo' ? S.promo : obj === 'dt' ? ui.dt : null;
    if (!target) return;
    let v = t.value;
    if (t.hasAttribute('data-num')) v = v.replace(/\D/g, '') ? parseInt(v.replace(/\D/g, ''), 10) : null;
    target[key] = v;
    if (obj === 'promo') {
      save();
      if (key === 'percent') { const pv = $('#pv'); if (pv) pv.textContent = `−${v}%`; }
      const b = document.querySelector('.banner .ttl'); if (b) b.textContent = `${S.promo.title || 'Акция'} −${S.promo.percent}%`;
    }
    if (obj === 'draft') { const pp = $('#post-preview'); if (pp) pp.innerHTML = draftPreview(); }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('select[data-f]')) { const [, key] = t.dataset.f.split('.'); ui.draft[key] = t.value; return; }
    if (t.matches('input[type="date"][data-f]')) { const [obj, key] = t.dataset.f.split('.'); (obj === 'co' ? ui.co : ui.dt)[key] = t.value; return; }
    if (!t.matches('[data-upload]') || !t.files || !t.files[0]) return;
    const file = t.files[0];
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 720;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        ui.draft.img.push(c.toDataURL('image/jpeg', 0.8));
        rerender();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  // gallery dots
  document.addEventListener('scroll', (e) => {
    const t = e.target;
    if (!(t instanceof Element) || !t.matches('[data-gallery]')) return;
    const i = Math.round(t.scrollLeft / t.clientWidth);
    t.parentElement.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i));
  }, true);

  /* ================= Boot ================= */
  if (params.get('embed') === '1') document.body.classList.add('embed');
  if (SHOP.has) document.title = `${SHOP.name} — демо приложения`;
  document.querySelectorAll('a[data-keep-for]').forEach((a) => { a.href = SHOP.withName(a.getAttribute('href')); });
  if (IN_TG) {
    document.body.classList.add('in-tg');
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor('#0a0a0b');
      tg.setBackgroundColor('#0a0a0b');
      if (tg.setBottomBarColor) tg.setBottomBarColor('#0a0a0b');
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      tg.BackButton.onClick(back);
    } catch (e) { /* older clients */ }

    // Keep content clear of Telegram's own controls (close / ⋯ buttons in fullscreen, notch, home bar)
    const applyInsets = () => {
      const sa = tg.safeAreaInset || {};
      const csa = tg.contentSafeAreaInset || {};
      let top = (sa.top || 0) + (csa.top || 0);
      const bottom = (sa.bottom || 0) + (csa.bottom || 0);
      if (tg.isFullscreen && !csa.top) top = Math.max(top, 92);
      if (top) top += 6;
      const root = document.documentElement.style;
      root.setProperty('--safe-top', `max(env(safe-area-inset-top, 0px), ${top}px)`);
      root.setProperty('--safe-bottom', `max(env(safe-area-inset-bottom, 0px), ${bottom}px)`);
    };
    applyInsets();
    ['safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged', 'viewportChanged'].forEach((ev) => {
      try { tg.onEvent(ev, applyInsets); } catch (e) { /* older clients */ }
    });
  }
  document.querySelectorAll('#seg button').forEach((b) => b.addEventListener('click', () => setRole(b.dataset.r)));
  $('#resetBtn').addEventListener('click', A.reset);

  // sync between tabs/iframes of the same browser
  window.addEventListener('storage', (e) => { if (e.key === KEY) { S = load(); rerender(); } });

  render();
})();
