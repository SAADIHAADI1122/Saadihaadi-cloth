
/* Simple static SPA with hash routing */
const $ = (sel, el=document) => el.querySelector(sel);
const $$ = (sel, el=document) => Array.from(el.querySelectorAll(sel));

const state = {
  cart: JSON.parse(localStorage.getItem('saadihaadi_cart') || '[]'),
  products: [],
  current: null
};

function saveCart(){
  localStorage.setItem('saadihaadi_cart', JSON.stringify(state.cart));
  updateCartCount();
}

function updateCartCount(){
  const link = document.getElementById('cartLink');
  const items = state.cart.reduce((s,i)=> s + i.qty, 0);
  link.textContent = `Cart (${items})`;
}

async function loadProducts(){
  if (state.products.length) return state.products;
  const res = await fetch('products.json');
  state.products = await res.json();
  return state.products;
}

function route(){
  const r = location.hash.replace(/^#/, '') || '/';
  const parts = r.split('/').filter(Boolean);
  if (parts.length === 0) renderHome();
  else if (parts[0] === 'shop') renderShop();
  else if (parts[0] === 'product' && parts[1]) renderProduct(parts[1]);
  else if (parts[0] === 'cart') renderCart();
  else if (parts[0] === 'checkout') renderCheckout();
  else renderHome();
}

function price(p){ return `${p.currency} ${p.price}`; }

/* Views */
async function renderHome(){
  const app = $('#app');
  const products = await loadProducts();
  const featured = products.filter(p=>p.featured);
  const heroImg = (featured[0]?.images?.[0]) || 'https://images.unsplash.com/photo-1520975682927-8b2c2b3a8a2a?q=80&w=1200&auto=format&fit=crop';

  app.innerHTML = `
    <section class="hero">
      <div class="hero-left">
        <h2 style="font-size:28px;margin:0">Latest Arrivals</h2>
        <p class="small" style="margin-top:8px">New seasonal collection — comfortable, stylish, and affordable.</p>
        <a class="btn" href="#/shop" style="display:inline-block;margin-top:12px">Shop Now</a>
      </div>
      <div class="hero-right">
        <img src="${heroImg}" alt="Latest Arrivals">
      </div>
    </section>

    <section style="margin-top:18px">
      <h3>Featured Collections</h3>
      <div class="grid">
        <a class="card" href="#/shop?cat=Women">
          <img src="https://images.unsplash.com/photo-1520975682927-8b2c2b3a8a2a?q=80&w=1400&auto=format&fit=crop" alt="women">
          <h3>Women</h3><p class="small">Latest women's wear</p>
        </a>
        <a class="card" href="#/shop?cat=Men">
          <img src="https://images.unsplash.com/photo-1520975690021-903ce2d3d5a3?q=80&w=1400&auto=format&fit=crop" alt="men">
          <h3>Men</h3><p class="small">Kurta, shirts, tees</p>
        </a>
        <a class="card" href="#/shop?cat=Kids">
          <img src="https://images.unsplash.com/photo-1593032465174-7b6f6b3d4f7b?q=80&w=1400&auto=format&fit=crop" alt="kids">
          <h3>Kids</h3><p class="small">Comfortable kidswear</p>
        </a>
      </div>
    </section>

    <section style="margin-top:28px">
      <h3>Bestsellers</h3>
      <div class="grid" id="bestGrid"></div>
    </section>

    <section style="margin-top:28px;display:flex;gap:20px;align-items:center">
      <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=800&auto=format&fit=crop" alt="about" style="width:160px;border-radius:8px">
      <div>
        <h3>About SaadiHaadi</h3>
        <p class="small">SaadiHaadi is a local online clothing store offering latest styles and reliable service. We focus on quality fabrics and fair prices. Orders shipped nationwide. Contact us on WhatsApp for quick support.</p>
      </div>
    </section>
  `;

  const grid = $('#bestGrid');
  products.slice(0,4).forEach(p => {
    grid.insertAdjacentHTML('beforeend', `
      <a class="card" href="#/product/${p.id}">
        <img src="${p.images[0]}" alt="${p.title}">
        <h3>${p.title}</h3>
        <p class="small">${price(p)}</p>
      </a>
    `);
  });
}

function getQuery(){
  const q = {};
  (location.hash.split('?')[1] || '').split('&').forEach(pair=>{
    if(!pair) return;
    const [k,v] = pair.split('=');
    q[decodeURIComponent(k)] = decodeURIComponent(v||'');
  });
  return q;
}

async function renderShop(){
  const app = $('#app');
  const products = await loadProducts();
  const q = getQuery();
  const initCat = q.cat || 'All';
  const cats = ['All', ...Array.from(new Set(products.map(p=>p.category)))];
  app.innerHTML = `
    <h2>Shop</h2>
    <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:8px">
      <div>Category:
        <select id="catSel" style="margin-left:8px">
          ${cats.map(c=>`<option ${c===initCat?'selected':''}>${c}</option>`).join('')}
        </select>
      </div>
      <div>Size:
        <select id="sizeSel" style="margin-left:8px">
          <option>All</option><option>XS</option><option>S</option><option>M</option><option>L</option><option>XL</option>
        </select>
      </div>
      <div style="margin-left:auto"><input id="searchBox" placeholder="Search products..."></div>
    </div>
    <div class="grid" id="shopGrid" style="margin-top:16px"></div>
  `;
  const grid = $('#shopGrid');
  function repaint(){
    const category = $('#catSel').value;
    const size = $('#sizeSel').value;
    const term = $('#searchBox').value.trim().toLowerCase();
    grid.innerHTML='';
    products.filter(p=>{
      if (category!=='All' && p.category!==category) return false;
      if (size!=='All' && !(p.sizes||[]).includes(size)) return false;
      if (term && !(`${p.title} ${p.description}`.toLowerCase().includes(term))) return false;
      return true;
    }).forEach(p=>{
      grid.insertAdjacentHTML('beforeend', `
        <a class="card" href="#/product/${p.id}">
          <img src="${p.images[0]}" alt="${p.title}">
          <h3>${p.title}</h3>
          <p class="small">${price(p)}</p>
        </a>
      `);
    });
    if (!grid.children.length){
      grid.innerHTML = `<div class="small">No products found.</div>`;
    }
  }
  repaint();
  $('#catSel').addEventListener('change', repaint);
  $('#sizeSel').addEventListener('change', repaint);
  $('#searchBox').addEventListener('input', repaint);
}

async function renderProduct(id){
  const app = $('#app');
  const products = await loadProducts();
  const p = products.find(x=>x.id===id);
  if(!p){ app.innerHTML = '<div>Product not found.</div>'; return; }
  let imgIndex = 0;
  app.innerHTML = `
    <div class="product-page">
      <div class="product-images">
        <img id="mainImg" src="${p.images[0]}" alt="${p.title}">
        <div class="variants" id="thumbs"></div>
      </div>
      <div>
        <h2>${p.title}</h2>
        <div class="small">${price(p)}</div>
        <p class="small" style="margin-top:12px">${p.description}</p>
        <div style="margin-top:12">
          <div class="small">Size</div>
          <div id="sizeWrap" style="display:flex;gap:8px;margin-top:6px"></div>
          <div style="margin-top:12px">
            <div class="small">Color</div>
            <div id="colorWrap" style="display:flex;gap:8px;margin-top:6px;align-items:center"></div>
          </div>
          <div style="margin-top:18px;display:flex;gap:10px">
            <button class="btn" id="addBtn">Add to Cart</button>
            <a class="icon-btn" href="https://wa.me/923001234567" target="_blank">Order on WhatsApp</a>
          </div>
          <div style="margin-top:12px" class="small">Shipping: Flat PKR 250 nationwide. Free over PKR 5000.</div>
        </div>
      </div>
    </div>
  `;
  const thumbs = $('#thumbs');
  p.images.forEach((src, idx)=>{
    const el = document.createElement('img');
    el.src = src; el.alt = 'thumb';
    el.style = `width:76px;height:76px;object-fit:cover;border-radius:6px;cursor:pointer;border:${idx===imgIndex?'2px solid var(--accent)':'1px solid #eee'};margin-right:8px`;
    el.addEventListener('click', ()=>{
      imgIndex = idx;
      $('#mainImg').src = src;
      $$('#thumbs img').forEach((t,i)=> t.style.border = i===idx ? '2px solid var(--accent)' : '1px solid #eee');
    });
    thumbs.appendChild(el);
  });

  const sizeWrap = $('#sizeWrap');
  (p.sizes||[]).forEach(s=>{
    const b = document.createElement('button');
    b.textContent = s; b.className='icon-btn';
    b.style.border='1px solid #ddd';
    b.addEventListener('click', ()=>{
      $$('#sizeWrap .icon-btn').forEach(x=>x.style.border='1px solid #ddd');
      b.style.border='1px solid var(--accent)';
      sizeWrap.dataset.val = s;
    });
    sizeWrap.appendChild(b);
  });
  sizeWrap.dataset.val = (p.sizes||[])[0] || '';

  const colorWrap = $('#colorWrap');
  (p.colors||[]).forEach(c=>{
    const d = document.createElement('div');
    d.className='color-swatch'; d.style.background=c;
    d.addEventListener('click', ()=>{
      $$('#colorWrap .color-swatch').forEach(x=>x.style.border='1px solid #ddd');
      d.style.border='2px solid var(--accent)';
      colorWrap.dataset.val = c;
    });
    colorWrap.appendChild(d);
  });
  colorWrap.dataset.val = (p.colors||[])[0] || '';

  $('#addBtn').addEventListener('click', ()=>{
    const selected = { size:sizeWrap.dataset.val || null, color:colorWrap.dataset.val || null };
    addToCart(p, 1, selected);
    location.hash = '#/cart';
  });
}

function addToCart(product, qty, selected){
  // Find by id + selected combination
  const key = JSON.stringify(selected||{});
  const idx = state.cart.findIndex(i => i.id===product.id && JSON.stringify(i.selected)===key);
  if (idx>-1) state.cart[idx].qty += qty;
  else state.cart.push({ ...product, qty, selected });
  saveCart();
}

function updateQty(item, qty){
  const key = JSON.stringify(item.selected||{});
  const idx = state.cart.findIndex(i => i.id===item.id && JSON.stringify(i.selected)===key);
  if (idx>-1){
    if (qty<=0) state.cart.splice(idx,1);
    else state.cart[idx].qty = qty;
  }
  saveCart();
}

function removeItem(item){
  updateQty(item, 0);
}

function cartTotal(){
  return state.cart.reduce((s,i)=> s + i.price * i.qty, 0);
}

function renderCart(){
  const app = $('#app');
  if (!state.cart.length){
    app.innerHTML = `<h2>Cart</h2><div class="small">Your cart is empty. <a href="#/shop">Shop now</a></div>`;
    return;
  }
  app.innerHTML = `
    <h2>Cart</h2>
    <div class="cart-list" id="cartList"></div>
    <div style="margin-top:18px;display:flex;justify-content:space-between;align-items:center">
      <div>
        <div class="small">Subtotal</div>
        <div style="font-size:18px;font-weight:700">PKR ${cartTotal()}</div>
        <div class="small">Shipping calculated at checkout</div>
      </div>
      <div style="display:flex;gap:8px">
        <a class="btn" href="#/checkout">Proceed to Checkout</a>
        <a class="icon-btn" href="#/shop">Continue Shopping</a>
      </div>
    </div>
  `;
  const list = $('#cartList');
  state.cart.forEach(item=>{
    const row = document.createElement('div');
    row.className='cart-item';
    row.innerHTML = `
      <img src="${item.images[0]}" alt="${item.title}">
      <div style="flex:1">
        <div style="font-weight:600">${item.title}</div>
        <div class="small">Size: ${item.selected?.size||'-'} • Color: <span style="display:inline-block;width:12px;height:12px;background:${item.selected?.color};border-radius:4px;margin-left:6px;vertical-align:middle"></span></div>
        <div style="margin-top:8px">
          <button class="icon-btn dec">-</button>
          <span class="qty" style="padding:0 10px">${item.qty}</span>
          <button class="icon-btn inc">+</button>
        </div>
      </div>
      <div style="text-align:right">
        <div style="font-weight:700">PKR ${item.price * item.qty}</div>
        <div class="small" style="margin-top:8px"><button class="icon-btn remove">Remove</button></div>
      </div>
    `;
    row.querySelector('.inc').addEventListener('click', ()=>{
      updateQty(item, item.qty+1); renderCart();
    });
    row.querySelector('.dec').addEventListener('click', ()=>{
      updateQty(item, item.qty-1); renderCart();
    });
    row.querySelector('.remove').addEventListener('click', ()=>{
      removeItem(item); renderCart();
    });
    list.appendChild(row);
  });
}

function renderCheckout(){
  const app = $('#app');
  if (!state.cart.length){
    app.innerHTML = `<div class="small">Your cart is empty. <a href="#/shop">Shop now</a></div>`;
    return;
  }
  const subtotal = cartTotal();
  const shipping = subtotal > 5000 ? 0 : 250;
  const total = subtotal + shipping;
  app.innerHTML = `
    <h2>Checkout</h2>
    <div style="display:grid;grid-template-columns:1fr 360px;gap:20px;margin-top:12px">
      <div style="background:#fff;padding:12px;border-radius:8px;border:1px solid #eee">
        <h3>Delivery details</h3>
        <div style="display:grid;gap:8px">
          <div><label>Full name</label><input id="name"></div>
          <div><label>Phone (WhatsApp)</label><input id="phone"></div>
          <div><label>City</label><input id="city"></div>
          <div><label>Delivery address</label><textarea id="address"></textarea></div>
          <div>Payment:
            <select id="payment" style="margin-left:8px">
              <option>COD</option>
              <option>Bank Transfer</option>
            </select>
          </div>
          <div style="margin-top:10px">
            <button class="btn" id="placeBtn">Place Order</button>
          </div>
        </div>
      </div>
      <aside style="background:#fff;padding:12px;border-radius:8px;border:1px solid #eee">
        <h3>Order summary</h3>
        <div id="summary"></div>
        <div style="border-top:1px dashed #eee;padding-top:8px;margin-top:8px;display:flex;justify-content:space-between">
          <div class="small">Subtotal</div><div>PKR ${subtotal}</div>
        </div>
        <div style="display:flex;justify-content:space-between;font-weight:700;margin-top:6px">
          <div>Total</div><div>PKR ${total}</div>
        </div>
        <div class="small" style="margin-top:6px">Shipping: PKR ${shipping} (free over PKR 5000)</div>
      </aside>
    </div>
  `;
  const sum = $('#summary');
  state.cart.forEach(it=>{
    const row = document.createElement('div');
    row.style = 'display:flex;justify-content:space-between;margin:6px 0';
    row.innerHTML = `<div><div style="font-weight:600">${it.title}</div><div class="small">Qty: ${it.qty}</div></div><div>PKR ${it.price*it.qty}</div>`;
    sum.appendChild(row);
  });
  $('#placeBtn').addEventListener('click', ()=>{
    const order = {
      id: 'ORD' + Date.now(),
      items: state.cart,
      subtotal, shipping, total,
      customer: {
        name: $('#name').value, phone: $('#phone').value, city: $('#city').value, address: $('#address').value, payment: $('#payment').value
      },
      createdAt: new Date().toISOString()
    };
    console.log('ORDER', order);
    // Clear cart and show thank you
    state.cart = []; saveCart();
    $('#app').innerHTML = `
      <div style="text-align:center;padding:40px">
        <h2>Thank you — Order placed!</h2>
        <p class="small">We received your order and will contact you on WhatsApp or phone shortly.</p>
        <a class="btn" href="#/">Back to Home</a>
      </div>
    `;
  });
}

window.addEventListener('hashchange', route);
window.addEventListener('load', ()=>{
  document.getElementById('year').textContent = new Date().getFullYear();
  updateCartCount();
  route();
});
