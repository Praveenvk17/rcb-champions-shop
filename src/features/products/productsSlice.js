import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { products as defaultProducts } from "../../data/productsData";

const API_BASE = "http://localhost:8080/api/products";
const JSON_HEADERS = { "Content-Type": "application/json" };
let isSeeding = false;

const sanitize = (val, fallback = "") => String(val ?? fallback).replace(/"/g, "'").trim();

const loadSavedCatalog = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem("rcbCatalogProducts"));
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : defaultProducts;
  } catch {
    return defaultProducts;
  }
};

export const fetchProductsFromDB = createAsyncThunk(
  "products/fetchFromDB",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(API_BASE);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const dbItems = await res.json();
      if (!Array.isArray(dbItems)) throw new Error(dbItems?.error || "Invalid response from Java server");

      if (dbItems.length < defaultProducts.length && !isSeeding) {
        isSeeding = true;
        try {
          const existingNames = new Set(dbItems.map((p) => p.name));
          for (const item of defaultProducts) {
            const name = sanitize(item.name);
            if (existingNames.has(name)) continue;
            try {
              await fetch(API_BASE, {
                method: "POST",
                headers: JSON_HEADERS,
                body: JSON.stringify({
                  name,
                  brand: sanitize(item.brand, "RCB"),
                  category: sanitize(item.category, "Cricket Bats"),
                  spec: sanitize(item.spec),
                  price: Number(item.price) || 1000,
                  rating: Number(item.rating) || 4.5,
                  img: String(item.img || ""),
                  fallbackType: String(item.fallbackType || "bat"),
                  fallbackColor: String(item.fallbackColor || "#d32f2f")
                })
              });
            } catch (seedErr) {
              console.warn("Skipped item during seed:", name, seedErr);
            }
          }
          const seededItems = await (await fetch(API_BASE)).json();
          return Array.isArray(seededItems) && seededItems.length > 0 ? seededItems : defaultProducts;
        } finally {
          isSeeding = false;
        }
      }
      return dbItems;
    } catch (err) {
      console.warn("Java backend fallback to local catalog:", err.message);
      return rejectWithValue(err.message);
    }
  }
);

const syncProductMutation = (method, url, body) => async (arg, { dispatch }) => {
  const res = await fetch(typeof url === "function" ? url(arg) : url, {
    method,
    ...(body && { headers: JSON_HEADERS, body: JSON.stringify(arg) })
  });
  const data = method === "POST" ? await res.json() : null;
  dispatch(fetchProductsFromDB());
  return method === "POST" ? { ...arg, id: data?.id || Date.now() } : arg;
};

export const createProductInDB = createAsyncThunk("products/createInDB", syncProductMutation("POST", API_BASE, true));
export const updateProductInDB = createAsyncThunk("products/updateInDB", syncProductMutation("PUT", API_BASE, true));
export const deleteProductFromDB = createAsyncThunk("products/deleteFromDB", syncProductMutation("DELETE", (id) => `${API_BASE}?id=${id}`, false));

const ensureList = (state) => (Array.isArray(state.items) ? state.items : defaultProducts);

const productsSlice = createSlice({
  name: "products",
  initialState: { items: loadSavedCatalog(), loading: false, dbConnected: false },
  reducers: {
    addProduct: (state, { payload }) => {
      const list = ensureList(state);
      const maxId = list.reduce((max, item) => Math.max(max, item.id || 0), 0);
      state.items = [{ ...payload, id: maxId + 1 }, ...list];
    },
    updateProduct: (state, { payload }) => {
      state.items = ensureList(state).map((p) => (p.id === payload.id ? { ...p, ...payload } : p));
    },
    deleteProduct: (state, { payload }) => {
      state.items = ensureList(state).filter((p) => p.id !== payload);
    },
    resetDefaultCatalog: (state) => {
      state.items = defaultProducts;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProductsFromDB.pending, (state) => { state.loading = true; })
      .addCase(fetchProductsFromDB.fulfilled, (state, { payload }) => {
        state.loading = false;
        if (Array.isArray(payload) && payload.length > 0) {
          state.items = payload;
          state.dbConnected = true;
        }
      })
      .addCase(fetchProductsFromDB.rejected, (state) => {
        state.loading = false;
        state.dbConnected = false;
        if (!Array.isArray(state.items) || state.items.length === 0) state.items = defaultProducts;
      });
  }
});

export const { addProduct, updateProduct, deleteProduct, resetDefaultCatalog } = productsSlice.actions;
export default productsSlice.reducer;