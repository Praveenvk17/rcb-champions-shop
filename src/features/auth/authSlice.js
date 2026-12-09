import { createSlice } from "@reduxjs/toolkit";

// Simulated JWT Generator with Expiry Timestamp (30 mins)
function createMockJwt(email, role) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(
    JSON.stringify({
      sub: email,
      role,
      exp: Math.floor(Date.now() / 1000) + 30 * 60
    })
  );
  return `${header}.${payload}.rcb_sig_${Date.now()}`;
}

const savedAuth = JSON.parse(localStorage.getItem("rcbAuthSession")) || {
  user: null,
  token: null,
  expiresAt: null
};

const authSlice = createSlice({
  name: "auth",
  initialState: savedAuth,
  reducers: {
    loginSuccess: (state, action) => {
      const { name, email, role } = action.payload;
      const token = createMockJwt(email, role);
      state.user = { name, email, role };
      state.token = token;
      state.expiresAt = Date.now() + 30 * 60 * 1000;
    },
    refreshSession: (state) => {
      if (state.user) {
        state.token = createMockJwt(state.user.email, state.user.role);
        state.expiresAt = Date.now() + 30 * 60 * 1000;
      }
    },
    logoutUser: (state) => {
      state.user = null;
      state.token = null;
      state.expiresAt = null;
    }
  }
});

export const { loginSuccess, refreshSession, logoutUser } = authSlice.actions;
export default authSlice.reducer;