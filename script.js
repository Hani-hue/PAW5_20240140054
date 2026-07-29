const API_BASE = 'https://dummyjson.com/products';

const searchInput = document.getElementById('searchInput');
const categorySelect = document.getElementById('categorySelect');
const sortSelect = document.getElementById('sortSelect');
const resultCount = document.getElementById('resultCount');
const productGrid = document.getElementById('productGrid');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const emptyState = document.getElementById('emptyState');
const retryBtn = document.getElementById('retryBtn');

let allProducts = [];   // full dataset from API, cached client-side
let debounceTimer = null;

const rupiah = (usd) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(usd);

function starIcon() {
  return `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 6.9L12 17.3 5.7 20.8l1.7-6.9L2 9.2l7.1-.6z"/></svg>`;
}

function productCard(p) {
  const hasDiscount = p.discountPercentage && p.discountPercentage > 0;
  const original = hasDiscount ? p.price / (1 - p.discountPercentage / 100) : null;
  const lowStock = p.stock <= 10;

  return `
    <article class="card">
      ${hasDiscount ? `<span class="tag">-${Math.round(p.discountPercentage)}%</span>` : ''}
      <div class="card__media">
        <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" />
      </div>
      <div class="card__body">
        <span class="card__category">${p.category}</span>
        <h3 class="card__title">${p.title}</h3>
        <div class="card__meta">
          <div>
            ${hasDiscount ? `<span class="card__price-original">${rupiah(original)}</span>` : ''}
            <span class="card__price">${rupiah(p.price)}</span>
            <div class="card__stock ${lowStock ? 'card__stock--low' : ''}">
              ${lowStock ? `sisa ${p.stock}` : 'stok tersedia'}
            </div>
          </div>
          <div class="card__rating">${starIcon()} ${p.rating}</div>
        </div>
      </div>
    </article>
  `;
}

function applyFiltersAndRender() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;
  const sort = sortSelect.value;

  let list = allProducts.filter((p) => {
    const matchesQuery = !query || p.title.toLowerCase().includes(query) || p.category.toLowerCase().includes(query);
    const matchesCategory = !category || p.category === category;
    return matchesQuery && matchesCategory;
  });

  if (sort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
  if (sort === 'rating-desc') list = [...list].sort((a, b) => b.rating - a.rating);

  errorState.hidden = true;

  if (list.length === 0) {
    productGrid.hidden = true;
    emptyState.hidden = false;
    resultCount.textContent = '0 produk ditemukan';
    return;
  }

  emptyState.hidden = true;
  productGrid.hidden = false;
  productGrid.innerHTML = list.map(productCard).join('');
  resultCount.textContent = `${list.length} produk ditampilkan`;
}

function populateCategories(products) {
  const categories = [...new Set(products.map((p) => p.category))].sort();
  categorySelect.innerHTML =
    '<option value="">Semua kategori</option>' +
    categories.map((c) => `<option value="${c}">${c}</option>`).join('');
}

async function loadProducts() {
  productGrid.hidden = true;
  errorState.hidden = true;
  emptyState.hidden = true;
  resultCount.textContent = 'Memuat etalase…';

  try {
    // limit=0 asks dummyjson to return the full catalog instead of the default 30
    const response = await fetch(`${API_BASE}?limit=0`);

    if (!response.ok) {
      throw new Error(`Server merespons dengan status ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data.products) || data.products.length === 0) {
      throw new Error('Data produk kosong atau format tidak sesuai.');
    }

    allProducts = data.products;
    populateCategories(allProducts);
    applyFiltersAndRender();
  } catch (error) {
    console.error('Gagal mengambil data produk:', error);
    productGrid.hidden = true;
    emptyState.hidden = true;
    errorState.hidden = false;
    errorMessage.textContent =
      error.message === 'Failed to fetch'
        ? 'Tidak dapat terhubung ke server. Periksa koneksi internet kamu.'
        : error.message;
  }
}

searchInput.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(applyFiltersAndRender, 250);
});
categorySelect.addEventListener('change', applyFiltersAndRender);
sortSelect.addEventListener('change', applyFiltersAndRender);
retryBtn.addEventListener('click', loadProducts);

loadProducts();