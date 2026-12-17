import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  onSnapshot,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDUXWOIgFzy8PlcTSS6xGK0vzdZQtvTDW8",
  authDomain: "quick-drop-local.firebaseapp.com",
  projectId: "quick-drop-local",
  storageBucket: "quick-drop-local.firebasestorage.app",
  messagingSenderId: "1035987622256",
  appId: "1:1035987622256:web:7cbbfbe2fb96a45daf97b5",
  measurementId: "G-ZD63ENTXLD"
};

const ADMIN_PIN = "8285";
const SESSION_KEY = "quickdrop_user_v2";
const ADMIN_FLAG_KEY = "quickdrop_owner_unlocked_v2";

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let user = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
let ownerUnlocked = localStorage.getItem(ADMIN_FLAG_KEY) === "true";
let products = [];
let orders = [];
let cart = {};
let activeCategory = "All";
let queryText = "";
let adminTapCount = 0;
let toastTimer = null;

// Elements
const loginScreen = document.getElementById("loginScreen");
const mainApp = document.getElementById("mainApp");
const phoneLoginForm = document.getElementById("phoneLoginForm");
const loginPhone = document.getElementById("loginPhone");
const loginName = document.getElementById("loginName");
const loginAddress = document.getElementById("loginAddress");
const secretAdminTrigger = document.getElementById("secretAdminTrigger");
const addressLine = document.getElementById("addressLine");
const accountBtn = document.getElementById("accountBtn");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");
const categoryChips = document.getElementById("categoryChips");
const productGrid = document.getElementById("productGrid");
const itemCounter = document.getElementById("itemCounter");
const shopView = document.getElementById("shopView");
const ordersView = document.getElementById("ordersView");
const adminView = document.getElementById("adminView");
const backShopBtn = document.getElementById("backShopBtn");
const myOrdersList = document.getElementById("myOrdersList");
const lockAdminBtn = document.getElementById("lockAdminBtn");
const productForm = document.getElementById("productForm");
const adminOrdersList = document.getElementById("adminOrdersList");
const adminCatalogList = document.getElementById("adminCatalogList");
const cartBar = document.getElementById("cartBar");
const cartCountPrice = document.getElementById("cartCountPrice");
const checkoutBtn = document.getElementById("checkoutBtn");
const tabHome = document.getElementById("tabHome");
const tabOrders = document.getElementById("tabOrders");
const tabAdmin = document.getElementById("tabAdmin");
const pinModal = document.getElementById("pinModal");
const pinForm = document.getElementById("pinForm");
const pinInput = document.getElementById("pinInput");
const pinCancelBtn = document.getElementById("pinCancelBtn");
const toast = document.getElementById("toast");

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add("hidden"), 2200);
}

function applyAccessState() {
  if (!user) {
    loginScreen.classList.remove("hidden");
    mainApp.classList.add("hidden");
    return;
  }
  loginScreen.classList.add("hidden");
  mainApp.classList.remove("hidden");

  const prefixName = user.name ? `${user.name} · ` : ""; addressLine.textContent = `${prefixName}${user.address} (+91${user.phone})`;

  // Admin tab sirf isi device par unlock hone ke baad dikhega
  tabAdmin.classList.toggle("hidden", !ownerUnlocked);
  if (!ownerUnlocked && !adminView.classList.contains("hidden")) {
    openTab("shop");
  }
}

function openTab(tabName) {
  shopView.classList.toggle("hidden", tabName !== "shop");
  ordersView.classList.toggle("hidden", tabName !== "orders");
  adminView.classList.toggle("hidden", tabName !== "admin" || !ownerUnlocked);

  tabHome.classList.toggle("active", tabName === "shop");
  tabOrders.classList.toggle("active", tabName === "orders");
  tabAdmin.classList.toggle("active", tabName === "admin");

  renderCartBar();
}

function renderCategories() {
  const uniqueCats = ["All", ...new Set(products.map((p) => (p.category || "Essentials").trim()))];
  categoryChips.innerHTML = "";
  uniqueCats.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chip ${activeCategory === cat ? "active" : ""}`; btn.textContent = cat; btn.addEventListener("click", () => { activeCategory = cat; renderCategories(); renderProducts(); }); categoryChips.appendChild(btn); }); }  function renderProducts() { const q = queryText.trim().toLowerCase(); const list = products.filter((p) => { const catOk = activeCategory === "All" \vert{}\vert{} (p.category \vert{}\vert{} "Essentials").trim() === activeCategory; const textOk = !q \vert{}\vert{} `${p.name || ""} ${p.category \vert{}\vert{} ""}`.toLowerCase().includes(q); return catOk && textOk; });  itemCounter.textContent = `${list.length} items`;
  productGrid.innerHTML = "";

  if (!list.length) {
    productGrid.innerHTML = `<p class="muted">No products found right now.</p>`;
    return;
  }

  list.forEach((prod) => {
    const qty = cart[prod.id] || 0;
    const card = document.createElement("article");
    card.className = "prod-card";
    card.innerHTML = `
      <div>
        <div class="prod-thumb">${prod.emoji || "🥑"}</div>
        <div style="margin-top:8px;">
          <div class="prod-cat">${prod.category || "Essentials"}</div>
          <div class="prod-name">${prod.name}</div>
          <div class="prod-unit">${prod.unit || "1 unit"}</div>
        </div>
      </div>
      <div class="prod-footer">
        <span class="prod-price">₹${Number(prod.price || 0).toFixed(0)}</span>
        <div class="btn-holder"></div>
      </div>
    `;

    const holder = card.querySelector(".btn-holder");
    if (qty === 0) {
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "add-btn";
      addBtn.textContent = "ADD";
      addBtn.addEventListener("click", () => {
        cart[prod.id] = 1;
        renderProducts();
        renderCartBar();
        showToast(`${prod.name} added`);
      });
      holder.appendChild(addBtn);
    } else {
      const stepper = document.createElement("div");
      stepper.className = "qty-stepper";
      stepper.innerHTML = `
        <button type="button" class="minus">−</button>
        <span>${qty}</span>
        <button type="button" class="plus">+</button>
      `;
      stepper.querySelector(".minus").addEventListener("click", () => {
        if (cart[prod.id] <= 1) delete cart[prod.id];
        else cart[prod.id] -= 1;
        renderProducts();
        renderCartBar();
      });
      stepper.querySelector(".plus").addEventListener("click", () => {
        cart[prod.id] += 1;
        renderProducts();
        renderCartBar();
      });
      holder.appendChild(stepper);
    }

    productGrid.appendChild(card);
  });
}

function renderCartBar() {
  if (!user || shopView.classList.contains("hidden")) {
    cartBar.classList.add("hidden");
    return;
  }

  let count = 0;
  let total = 0;
  Object.entries(cart).forEach(([id, qty]) => {
    const found = products.find((p) => p.id === id);
    if (found) {
      count += qty;
      total += qty * Number(found.price || 0);
    }
  });

  if (count === 0) {
    cartBar.classList.add("hidden");
    return;
  }

  cartBar.classList.remove("hidden");
  cartCountPrice.textContent = `${count}${count === 
