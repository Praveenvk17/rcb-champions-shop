import { createSlice, createSelector } from "@reduxjs/toolkit";

const loadCart = () => {
  try {
    return JSON.parse(localStorage.getItem("rcbCartFinal")) || [];
  } catch {
    return [];
  }
};

const cartSlice = createSlice({
  name: "cart",
  initialState: { items: loadCart() },
  reducers: {
    addToCart: (state, { payload }) => {
      const existing = state.items.find((i) => i.id === payload.id);
      existing ? (existing.quantity += 1) : state.items.push({ ...payload, quantity: 1 });
    },
    updateQuantity: (state, { payload: { id, change } }) => {
      const item = state.items.find((i) => i.id === id);
      if (!item) return;
      item.quantity += change;
      if (item.quantity <= 0) state.items = state.items.filter((i) => i.id !== id);
    },
    removeFromCart: (state, { payload }) => {
      state.items = state.items.filter((i) => i.id !== payload);
    },
    clearCart: (state) => {
      state.items = [];
    }
  }
});

export const { addToCart, updateQuantity, removeFromCart, clearCart } = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartTotalCount = createSelector([selectCartItems], (items) =>
  items.reduce((sum, i) => sum + i.quantity, 0)
);
export const selectCartTotalPrice = createSelector([selectCartItems], (items) =>
  items.reduce((sum, i) => sum + i.price * i.quantity, 0)
);

export default cartSlice.reducer;