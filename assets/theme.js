/* LED Mansion Theme - theme.js
   Cloned from: ledmansion.art
*/

/* ============================================================
   CART API
   ============================================================ */
const Cart = {
  async get() {
    const res = await fetch('/cart.js');
    return res.json();
  },
  async add(id, quantity = 1, properties = {}) {
    const res = await fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, quantity, properties })
    });
    return res.json();
  },
  async change(id, quantity) {
    const res = await fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, quantity })
    });
    return res.json();
  },
  async update(updates) {
    const res = await fetch('/cart/update.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ updates })
    });
    return res.json();
  }
};

/* ============================================================
   CART DRAWER
   ============================================================ */
class CartDrawer {
  constructor() {
    this.drawer = document.getElementById('cart-drawer');
    this.overlay = document.getElementById('cart-drawer-overlay');
    this.countEl = document.querySelectorAll('.header__cart-count');
    this.init();
  }

  init() {
    document.querySelectorAll('[data-open-cart]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.open();
      });
    });
    this.overlay?.addEventListener('click', () => this.close());
    document.querySelector('.cart-drawer__close')?.addEventListener('click', () => this.close());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });
    document.addEventListener('cart:updated', () => this.renderItems());
  }

  open() {
    this.drawer?.classList.add('open');
    this.overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
    this.renderItems();
  }

  close() {
    this.drawer?.classList.remove('open');
    this.overlay?.classList.remove('open');
    document.body.style.overflow = '';
  }

  async renderItems() {
    const cart = await Cart.get();
    this.updateCount(cart.item_count);
    const body = this.drawer?.querySelector('.cart-drawer__body');
    const footer = this.drawer?.querySelector('.cart-drawer__footer');
    if (!body) return;

    if (cart.items.length === 0) {
      body.innerHTML = '<div class="cart-drawer__empty">Your cart is empty</div>';
      if (footer) footer.style.display = 'none';
      return;
    }

    if (footer) footer.style.display = '';
    body.innerHTML = cart.items.map(item => `
      <div class="cart-drawer__item" style="display:flex;gap:12px;padding:16px 0;border-bottom:1px solid #eee;">
        <img src="${item.image}" alt="${item.product_title}" style="width:70px;height:70px;object-fit:cover;">
        <div style="flex:1;min-width:0;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:4px;">${item.product_title}</div>
          <div style="font-size:11px;color:#888;margin-bottom:8px;">${item.variant_title !== 'Default Title' ? item.variant_title : ''}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div class="quantity-selector">
              <button class="quantity-selector__btn" data-change="${item.key}" data-qty="${item.quantity - 1}">−</button>
              <input class="quantity-selector__input" type="number" value="${item.quantity}" min="0" data-key="${item.key}" readonly>
              <button class="quantity-selector__btn" data-change="${item.key}" data-qty="${item.quantity + 1}">+</button>
            </div>
            <div style="font-size:13px;font-weight:700;">${this.formatMoney(item.final_line_price)}</div>
          </div>
        </div>
      </div>
    `).join('');

    // Bind quantity change
    body.querySelectorAll('[data-change]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const key = btn.dataset.change;
        const qty = parseInt(btn.dataset.qty);
        await Cart.change(key, qty < 0 ? 0 : qty);
        document.dispatchEvent(new CustomEvent('cart:updated'));
      });
    });

    // Update subtotal
    const subtotalEl = footer?.querySelector('.cart-drawer__subtotal span:last-child');
    if (subtotalEl) subtotalEl.textContent = this.formatMoney(cart.total_price);
  }

  updateCount(count) {
    this.countEl.forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  }

  formatMoney(cents) {
    return '$' + (cents / 100).toFixed(2);
  }
}

/* ============================================================
   STICKY HEADER
   ============================================================ */
class StickyHeader {
  constructor() {
    this.header = document.querySelector('.header-wrapper');
    if (!this.header) return;
    this.lastScroll = 0;
    this.threshold = 100;
    this.init();
  }

  init() {
    window.addEventListener('scroll', () => this.onScroll(), { passive: true });
  }

  onScroll() {
    const current = window.pageYOffset;
    if (current > this.threshold) {
      this.header.classList.add('header--scrolled');
    } else {
      this.header.classList.remove('header--scrolled');
    }
    this.lastScroll = current;
  }
}

/* ============================================================
   MOBILE MENU
   ============================================================ */
class MobileMenu {
  constructor() {
    this.menu = document.getElementById('mobile-menu');
    this.overlay = document.getElementById('mobile-overlay');
    this.init();
  }

  init() {
    document.querySelector('.header__hamburger')?.addEventListener('click', () => this.open());
    document.querySelector('.mobile-menu__close')?.addEventListener('click', () => this.close());
    this.overlay?.addEventListener('click', () => this.close());
  }

  open() {
    this.menu?.classList.add('open');
    this.overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.menu?.classList.remove('open');
    this.overlay?.classList.remove('open');
    document.body.style.overflow = '';
  }
}

/* ============================================================
   HERO SLIDESHOW
   ============================================================ */
class HeroSlideshow {
  constructor(el) {
    this.el = el;
    this.track = el.querySelector('.hero-slideshow__track');
    this.slides = el.querySelectorAll('.hero-slideshow__slide');
    this.dots = el.querySelectorAll('.hero-slideshow__dot');
    this.current = 0;
    this.total = this.slides.length;
    if (this.total < 2) return;
    this.init();
  }

  init() {
    this.dots.forEach((dot, i) => {
      dot.addEventListener('click', () => this.goTo(i));
    });
    this.autoPlay = setInterval(() => this.next(), 5000);
    this.el.addEventListener('mouseenter', () => clearInterval(this.autoPlay));
    this.el.addEventListener('mouseleave', () => {
      this.autoPlay = setInterval(() => this.next(), 5000);
    });
  }

  goTo(index) {
    this.current = (index + this.total) % this.total;
    this.track.style.transform = `translateX(-${this.current * 100}%)`;
    this.dots.forEach((d, i) => d.classList.toggle('active', i === this.current));
  }

  next() { this.goTo(this.current + 1); }
}

/* ============================================================
   PRODUCT GALLERY
   ============================================================ */
class ProductGallery {
  constructor(el) {
    this.main = el.querySelector('.product-gallery__main img');
    this.thumbs = el.querySelectorAll('.product-gallery__thumb');
    this.init();
  }

  init() {
    this.thumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', () => {
        this.thumbs.forEach(t => t.classList.remove('active'));
        thumb.classList.add('active');
        const src = thumb.querySelector('img')?.src;
        if (src && this.main) this.main.src = src;
      });
    });
  }
}

/* ============================================================
   VARIANT SELECTOR
   ============================================================ */
class VariantSelector {
  constructor(form) {
    this.form = form;
    this.btns = form.querySelectorAll('.variant-btn');
    this.priceEl = document.querySelector('.product-info__price');
    this.init();
  }

  init() {
    this.btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const group = btn.closest('.variant-group');
        group?.querySelectorAll('.variant-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.updateVariant();
      });
    });
  }

  updateVariant() {
    const selected = {};
    this.form.querySelectorAll('.variant-group').forEach(group => {
      const active = group.querySelector('.variant-btn.active');
      if (active) selected[group.dataset.option] = active.dataset.value;
    });
    // Find matching variant in product JSON
    const variants = window.__product_variants || [];
    const match = variants.find(v => {
      return Object.entries(selected).every(([k, val]) => v.options_with_values.some(o => o.name === k && o.value === val));
    });
    if (match) {
      const hiddenInput = this.form.querySelector('input[name="id"]');
      if (hiddenInput) hiddenInput.value = match.id;
      if (this.priceEl) this.priceEl.textContent = '$' + (match.price / 100).toFixed(2);
    }
  }
}

/* ============================================================
   ADD TO CART
   ============================================================ */
class AddToCart {
  constructor(form) {
    this.form = form;
    this.btn = form.querySelector('.btn--atc');
    this.init();
  }

  init() {
    this.form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = this.form.querySelector('input[name="id"]')?.value;
      if (!id) return;
      this.btn.textContent = 'ADDING...';
      this.btn.disabled = true;
      try {
        await Cart.add(id, 1);
        this.btn.textContent = 'ADDED!';
        document.dispatchEvent(new CustomEvent('cart:updated'));
        setTimeout(() => {
          const cartDrawer = window.__cartDrawer;
          if (cartDrawer) cartDrawer.open();
          else this.btn.textContent = 'ADD TO CART';
        }, 600);
      } catch (err) {
        this.btn.textContent = 'OUT OF STOCK';
      } finally {
        setTimeout(() => {
          this.btn.textContent = 'ADD TO CART';
          this.btn.disabled = false;
        }, 2000);
      }
    });
  }
}

/* ============================================================
   FAQ ACCORDION
   ============================================================ */
class FaqAccordion {
  constructor(el) {
    this.items = el.querySelectorAll('.faq-item');
    this.init();
  }

  init() {
    this.items.forEach(item => {
      item.querySelector('.faq-item__question')?.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        this.items.forEach(i => i.classList.remove('open'));
        if (!isOpen) item.classList.add('open');
      });
    });
  }
}

/* ============================================================
   BEFORE/AFTER SLIDER
   ============================================================ */
class BeforeAfterSlider {
  constructor(el) {
    this.el = el;
    this.handle = el.querySelector('.before-after__handle');
    this.before = el.querySelector('.before-after__before');
    this.dragging = false;
    this.init();
  }

  init() {
    this.handle?.addEventListener('mousedown', () => this.dragging = true);
    document.addEventListener('mousemove', (e) => this.onMove(e));
    document.addEventListener('mouseup', () => this.dragging = false);
    this.handle?.addEventListener('touchstart', () => this.dragging = true);
    document.addEventListener('touchmove', (e) => this.onMove(e.touches[0]));
    document.addEventListener('touchend', () => this.dragging = false);
  }

  onMove(e) {
    if (!this.dragging) return;
    const rect = this.el.getBoundingClientRect();
    let pct = ((e.clientX - rect.left) / rect.width) * 100;
    pct = Math.max(5, Math.min(95, pct));
    if (this.before) this.before.style.width = pct + '%';
    if (this.handle) this.handle.style.left = pct + '%';
  }
}

/* ============================================================
   COLLECTION FILTER
   ============================================================ */
class CollectionFilter {
  constructor() {
    this.filterGroups = document.querySelectorAll('.filter-group__title');
    this.init();
  }

  init() {
    this.filterGroups.forEach(title => {
      title.addEventListener('click', () => {
        const body = title.nextElementSibling;
        const isOpen = body?.style.display === 'flex';
        body.style.display = isOpen ? 'none' : 'flex';
      });
    });
  }
}

/* ============================================================
   COLLECTION VIEW TOGGLE
   ============================================================ */
function initViewToggle() {
  const btns = document.querySelectorAll('.view-btn');
  const grid = document.querySelector('.product-grid');
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      btns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cols = btn.dataset.cols;
      if (grid && cols) {
        grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
      }
    });
  });
}

/* ============================================================
   PREDICTIVE SEARCH
   ============================================================ */
class PredictiveSearch {
  constructor() {
    this.input = document.querySelector('.search-form input[type="search"]');
    this.results = document.querySelector('.search-predictions');
    if (!this.input) return;
    this.debounceTimer = null;
    this.init();
  }

  init() {
    this.input.addEventListener('input', () => {
      clearTimeout(this.debounceTimer);
      const q = this.input.value.trim();
      if (q.length < 2) { this.hide(); return; }
      this.debounceTimer = setTimeout(() => this.search(q), 300);
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-form')) this.hide();
    });
  }

  async search(q) {
    try {
      const res = await fetch(`/search/suggest.json?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=5`);
      const data = await res.json();
      this.render(data.resources?.results?.products || []);
    } catch (e) { this.hide(); }
  }

  render(products) {
    if (!this.results) return;
    if (!products.length) { this.hide(); return; }
    this.results.innerHTML = products.map(p => `
      <a href="${p.url}" class="search-prediction">
        <img src="${p.featured_image?.url || ''}" alt="${p.title}" style="width:40px;height:40px;object-fit:cover;">
        <span>${p.title}</span>
      </a>
    `).join('');
    this.results.style.display = 'block';
  }

  hide() {
    if (this.results) this.results.style.display = 'none';
  }
}

/* ============================================================
   NEWSLETTER POPUP
   ============================================================ */
class NewsletterPopup {
  constructor() {
    this.popup = document.getElementById('newsletter-popup');
    if (!this.popup) return;
    this.delay = parseInt(this.popup.dataset.delay || '5') * 1000;
    this.init();
  }

  init() {
    if (sessionStorage.getItem('popup-shown')) return;
    setTimeout(() => this.show(), this.delay);
    this.popup.querySelector('.popup__close')?.addEventListener('click', () => this.hide());
    this.popup.querySelector('.popup-overlay')?.addEventListener('click', () => this.hide());
  }

  show() {
    this.popup.classList.add('active');
    sessionStorage.setItem('popup-shown', '1');
  }

  hide() { this.popup.classList.remove('active'); }
}

/* ============================================================
   BACK TO TOP
   ============================================================ */
function initBackToTop() {
  const btn = document.querySelector('.back-to-top');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.style.display = window.pageYOffset > 400 ? 'flex' : 'none';
  }, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Sticky header
  new StickyHeader();

  // Cart drawer
  window.__cartDrawer = new CartDrawer();

  // Mobile menu
  new MobileMenu();

  // Hero slideshow
  document.querySelectorAll('.hero-slideshow').forEach(el => new HeroSlideshow(el));

  // Product gallery
  const galleryEl = document.querySelector('.product-gallery');
  if (galleryEl) new ProductGallery(galleryEl);

  // Variant selector
  const productForm = document.querySelector('.product-form');
  if (productForm) {
    new VariantSelector(productForm);
    new AddToCart(productForm);
  }

  // FAQ accordion
  const faqEl = document.querySelector('.faq-list');
  if (faqEl) new FaqAccordion(faqEl);

  // Before/after slider
  document.querySelectorAll('.before-after').forEach(el => new BeforeAfterSlider(el));

  // Collection filters
  new CollectionFilter();
  initViewToggle();

  // Search
  new PredictiveSearch();

  // Popup
  new NewsletterPopup();

  // Back to top
  initBackToTop();
});
