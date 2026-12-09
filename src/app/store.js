import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice";
import cartReducer from "../features/cart/cartSlice";
import reviewsReducer from "../features/reviews/reviewsSlice";
import productsReducer from "../features/products/productsSlice";

const persistenceMiddleware = (storeAPI) => (next) => (action) => {
  const result = next(action);
  const state = storeAPI.getState();

  localStorage.setItem("rcbAuthSession", JSON.stringify(state.auth));
  localStorage.setItem("rcbCartFinal", JSON.stringify(state.cart.items));
  localStorage.setItem("rcbProductReviews", JSON.stringify(state.reviews.byProductId));
  localStorage.setItem("rcbCatalogProducts", JSON.stringify(state.products.items));

  return result;
};

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    reviews: reviewsReducer,
    products: productsReducer
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(persistenceMiddleware)
});