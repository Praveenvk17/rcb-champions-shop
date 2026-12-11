import { createSlice } from "@reduxjs/toolkit";

const rev = (id, userName, headline, comment, helpful, date, rating = 5) => ({
  id, userName, rating, headline, comment, verified: true, helpful, date
});

const defaultReviews = {
  1: [
    rev("r1", "Virat Fan Club BLR", "Monster punch & balanced pickup!", "Used it in our TNCA league match yesterday. Ping off the middle is effortless and grains are super clean.", 24, "2 days ago"),
    rev("r2", "Karthik Raja", "100% Genuine MRF Hologram", "Pre-knocked nicely before dispatch. Worth every rupee for serious club cricketers.", 11, "1 week ago")
  ],
  14: [
    rev("r3", "Coach Sundar", "Holds seam even after 35 overs", "Authentic Kookaburra turf ball. Best shine retention for day-night academy matches.", 19, "4 days ago")
  ]
};

const loadReviews = () => {
  try {
    return JSON.parse(localStorage.getItem("rcbProductReviews")) || defaultReviews;
  } catch {
    return defaultReviews;
  }
};

const reviewsSlice = createSlice({
  name: "reviews",
  initialState: { byProductId: loadReviews() },
  reducers: {
    addProductReview: (state, { payload: { productId, review } }) => {
      (state.byProductId[productId] ??= []).unshift(review);
    },
    markReviewHelpful: (state, { payload: { productId, reviewId } }) => {
      const target = state.byProductId[productId]?.find((r) => r.id === reviewId);
      if (target) target.helpful += 1;
    }
  }
});

export const { addProductReview, markReviewHelpful } = reviewsSlice.actions;
export default reviewsSlice.reducer;