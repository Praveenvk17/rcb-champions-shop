import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { products as defaultProducts } from "../../data/productsData";

const API_BASE = "http://localhost:8080/api/products";
let isSeeding = false;

export const fetchProductsFromDB = createAsyncThunk(
  "products/fetchFromDB",
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(API_BASE);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const dbItems = await res.json();

      if (!Array.isArray(dbItems)) {
        throw new Error(dbItems?.error || "Invalid response from Java server");
      }

      // Seed missing default products only once (prevents React StrictMode double-seed)
      if (dbItems.length < defaultProducts.length && !isSeeding) {
        isSeeding = true;
        try {
          const existingNames = new Set(dbItems.map((p) => p.name));

          for (const item of defaultProducts) {
            const cleanName = String(item.name || "").replace(/"/g, "'").trim();
            if (existingNames.has(cleanName)) continue;

            try {
              await fetch(API_BASE, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  name: cleanName,
                  brand: String(item.brand || "RCB").replace(/"/g, "'"),
                  category: String(item.category || "Cricket Bats").replace(/"/g, "'"),
                  spec: String(item.spec || "").replace(/"/g, "'"),
                  price: Number(item.price) || 1000,
                  rating: Number(item.rating) || 4.5,
                  img: String(item.img || ""),
                  fallbackType: String(item.fallbackType || "bat"),
                  fallbackColor: String(item.fallbackColor || "#d32f2f")
                })
              });
            } catch (seedErr) {
              console.warn("Skipped item during seed:", cleanName, seedErr);
            }
          }

          const seededRes = await fetch(API_BASE);
          const seededItems = await seededRes.json();
          return Array.isArray(seededItems) && seededItems.length > 0
            ? seededItems
            : defaultProducts;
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

export const createProductInDB = createAsyncThunk(
  "products/createInDB",
  async (productData, { dispatch }) => {
    const res = await fetch(API_BASE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(productData)
    });
    const data = await res.json();
    dispatch(fetchProductsFromDB());
    return { ...productData, id: data.id || Date.now() };
  }
);

export const updateProductInDB = createAsyncThunk(
  "products/updateInDB",
  async (productData, { dispatch }) => {
    await fetch(API_BASE, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(productData)
    });
    dispatch(fetchProductsFromDB());
    return productData;
  }
);

export const deleteProductFromDB = createAsyncThunk(
  "products/deleteFromDB",
  async (productId, { dispatch }) => {
    await fetch(`${API_BASE}?id=${productId}`, { method: "DELETE" });
    dispatch(fetchProductsFromDB());
    return productId;
  }
);

let savedCatalog = null;
try {
  const parsed = JSON.parse(localStorage.getItem("rcbCatalogProducts"));
  if (Array.isArray(parsed) && parsed.length > 0) savedCatalog = parsed;
} catch {
  savedCatalog = null;
}

const productsSlice = createSlice({
  name: "products",
  initialState: {
    items: savedCatalog || defaultProducts,
    loading: false,
    dbConnected: false
  },
  reducers: {
    addProduct: (state, action) => {
      const list = Array.isArray(state.items) ? state.items : defaultProducts;
      const maxId = list.reduce((max, item) => Math.max(max, item.id || 0), 0);
      state.items = [{ ...action.payload, id: maxId + 1 }, ...list];
    },
    updateProduct: (state, action) => {
      if (!Array.isArray(state.items)) state.items = defaultProducts;
      const idx = state.items.findIndex((p) => p.id === action.payload.id);
      if (idx !== -1) state.items[idx] = { ...state.items[idx], ...action.payload };
    },
    deleteProduct: (state, action) => {
      if (!Array.isArray(state.items)) state.items = defaultProducts;
      state.items = state.items.filter((p) => p.id !== action.payload);
    },
    resetDefaultCatalog: (state) => {
      state.items = defaultProducts;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProductsFromDB.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchProductsFromDB.fulfilled, (state, action) => {
        state.loading = false;
        if (Array.isArray(action.payload) && action.payload.length > 0) {
          state.items = action.payload;
          state.dbConnected = true;
        }
      })
      .addCase(fetchProductsFromDB.rejected, (state) => {
        state.loading = false;
        state.dbConnected = false;
        if (!Array.isArray(state.items) || state.items.length === 0) {
          state.items = defaultProducts;
        }
      });
  }
});

export const { addProduct, updateProduct, deleteProduct, resetDefaultCatalog } = productsSlice.actions;
export default productsSlice.reducer;