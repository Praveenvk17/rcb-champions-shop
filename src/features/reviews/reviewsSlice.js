import { createSlice } from "@reduxjs/toolkit";

const defaultReviews = {
  1: [
    {
      id: "r1",
      userName: "Virat Fan Club BLR",
      rating: 5,
      headline: "Monster punch & balanced pickup!",
      comment: "Used it in our TNCA league match yesterday. Ping off the middle is effortless and grains are super clean.",
      verified: true,
      helpful: 24,
      date: "2 days ago"
    },
    {
      id: "r2",
      userName: "Karthik Raja",
      rating: 5,
      headline: "100% Genuine MRF Hologram",
      comment: "Pre-knocked nicely before dispatch. Worth every rupee for serious club cricketers.",
      verified: true,
      helpful: 11,
      date: "1 week ago"
    }
  ],
  14: [
    {
      id: "r3",
      userName: "Coach Sundar",
      rating: 5,
      headline: "Holds seam even after 35 overs",
      comment: "Authentic Kookaburra turf ball. Best shine retention for day-night academy matches.",
      verified: true,
      helpful: 19,
      date: "4 days ago"
    }
  ]
};

const savedReviews = JSON.parse(localStorage.getItem("rcbProductReviews")) || defaultReviews;

const reviewsSlice = createSlice({
  name: "reviews",
  initialState: {
    byProductId: savedReviews
  },
  reducers: {
    addProductReview: (state, action) => {
      const { productId, review } = action.payload;
      if (!state.byProductId[productId]) {
        state.byProductId[productId] = [];
      }
      state.byProductId[productId].unshift(review);
    },
    markReviewHelpful: (state, action) => {
      const { productId, reviewId } = action.payload;
      const list = state.byProductId[productId];
      if (list) {
        const target = list.find((r) => r.id === reviewId);
        if (target) target.helpful += 1;
      }
    }
  }
});

export const { addProductReview, markReviewHelpful } = reviewsSlice.actions;
export default reviewsSlice.reducer;