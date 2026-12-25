/* ASKHA — интерактив: меню, выбор размера, корзина, таймер. Без библиотек. */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const STORAGE_KEY = 'askha-bag-v1';
  const COLORS = {
    cargo: { img: 'assets/img/cargo-pants.png' },
    asphalt: { body: '#1a1a1a', print: '#c6ff00', string: '#efede6' },
    concrete: { body: '#9c9a94', print: '#111', string: '#111' },
    acid: { body: '#c6ff00', print: '#111', string: '#111' },
    brick: { body: '#b3401f', print: '#efede6', string: '#efede6' }
  };

  const shortName = (name) => name.replace(/^ASKHA\s+/, '');
  const fmt = (n) => n.toLocaleString('ru-RU').replace(/ /g, ' ') + ' ₽';

  /* ---------- Тост ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  /* ---------- Мобильное меню ---------- */
  const menuBtn = $('#menu-btn');
  const navLinks = $('#nav-links');
  menuBtn.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Закрыть' : 'Меню';
  });
  $$('a', navLinks).forEach((a) => a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.textContent = 'Меню';
  }));

  /* ---------- Корзина: хранение ---------- */
  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bag)); } catch (e) { /* приватный режим */ }
  }
  let bag = load();

  /* ---------- Корзина: отрисовка ---------- */
  const list = $('#bag-list');
  const empty = $('#bag-empty');
  const countEl = $('#bag-count');
  const totalEl = $('#bag-total');
  const checkout = $('#checkout');

  function hoodieSvg(id) {
    const c = COLORS[id] || COLORS.asphalt;
    if (c.img) return '<img class="drawer-photo" src="' + c.img + '" alt="">';
    return '<svg viewBox="0 0 400 420" aria-hidden="true" style="color:' + c.body +
      ';--print:' + c.print + ';--string:' + c.string + '"><use href="#' + (c.model || 'hoodie') + '"/></svg>';
  }

  function render() {
    list.innerHTML = '';
    let count = 0;
    let total = 0;
    bag.forEach((item, i) => {
      count += item.qty;
      total += item.qty * item.price;
      const li = document.createElement('li');
      li.innerHTML =
        hoodieSvg(item.id) +
        '<div>' +
          '<p class="drawer-item-name"></p>' +
          '<p class="drawer-item-meta">Размер ' + item.size + '</p>' +
          '<div class="qty">' +
            '<button type="button" data-act="dec" aria-label="Меньше">−</button>' +
            '<span>' + item.qty + '</span>' +
            '<button type="button" data-act="inc" aria-label="Больше">+</button>' +
          '</div>' +
        '</div>' +
        '<span class="drawer-item-price">' + fmt(item.qty * item.price) + '</span>';
      $('.drawer-item-name', li).textContent = shortName(item.name);
      $$('button', li).forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.act === 'inc') bag[i].qty = Math.min(bag[i].qty + 1, 5);
        else bag[i].qty -= 1;
        if (bag[i].qty <= 0) bag.splice(i, 1);
        save();
        render();
      }));
      list.appendChild(li);
    });
    countEl.textContent = String(count);
    totalEl.textContent = fmt(total);
    empty.hidden = bag.length > 0;
    checkout.disabled = bag.length === 0;
    checkout.style.opacity = bag.length ? '' : '.4';
  }

  /* ---------- Корзина: открыть/закрыть ---------- */
  const drawer = $('#drawer');
  const overlay = $('#overlay');
  let lastFocus = null;

  function openBag() {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('#bag-close').focus();
  }
  function closeBag() {
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    overlay.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  $('#bag-open').addEventListener('click', openBag);
  $('#bag-close').addEventListener('click', closeBag);
  overlay.addEventListener('click', closeBag);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) closeBag();
  });

  checkout.addEventListener('click', () => {
    toast('Онлайн-оплату скоро подключим. Пока пиши нам в Telegram');
  });

  /* ---------- Карточки: размер + добавить ---------- */
  $$('.card').forEach((card) => {
    const sizeBtns = $$('.sizes-pick button', card);
    sizeBtns.forEach((btn) => btn.addEventListener('click', () => {
      sizeBtns.forEach((b) => b.setAttribute('aria-checked', 'false'));
      btn.setAttribute('aria-checked', 'true');
    }));

    $('.add', card).addEventListener('click', () => {
      const picked = sizeBtns.find((b) => b.getAttribute('aria-checked') === 'true');
      if (!picked) {
        card.classList.remove('shake');
        void card.offsetWidth; // перезапуск анимации
        card.classList.add('shake');
        toast('Сначала выбери размер');
        return;
      }
      const id = card.dataset.id;
      const size = picked.textContent.trim();
      const existing = bag.find((it) => it.id === id && it.size === size);
      if (existing) existing.qty = Math.min(existing.qty + 1, 5);
      else bag.push({ id, size, name: card.dataset.name, price: Number(card.dataset.price), qty: 1 });
      save();
      render();
      countEl.classList.remove('bump');
      void countEl.offsetWidth;
      countEl.classList.add('bump');
      toast(shortName(card.dataset.name) + ', ' + size + ' — в корзине');
    });
  });

  /* ---------- Ссылки-заглушки ---------- */
  $$('[data-placeholder]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    toast('Ссылку скоро добавим');
  }));

  /* ---------- Таймер следующего дропа ---------- */
  const cd = $('#countdown');
  if (cd) {
    const target = new Date(cd.dataset.target).getTime();
    const units = {
      d: $('[data-unit="d"]', cd), h: $('[data-unit="h"]', cd),
      m: $('[data-unit="m"]', cd), s: $('[data-unit="s"]', cd)
    };
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      let diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 86400000); diff -= d * 86400000;
      const h = Math.floor(diff / 3600000); diff -= h * 3600000;
      const m = Math.floor(diff / 60000); diff -= m * 60000;
      const s = Math.floor(diff / 1000);
      units.d.textContent = pad(d);
      units.h.textContent = pad(h);
      units.m.textContent = pad(m);
      units.s.textContent = pad(s);
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Год в футере ---------- */
  $('#year').textContent = String(new Date().getFullYear());

  render();
})();
