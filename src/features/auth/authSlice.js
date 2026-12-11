import { createSlice } from "@reduxjs/toolkit";

const SESSION_MS = 30 * 60 * 1000;
const emptyAuth = { user: null, token: null, expiresAt: null };

const createMockJwt = (email, role) => {
  const encode = (obj) => btoa(JSON.stringify(obj));
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: email, role, exp: Math.floor((Date.now() + SESSION_MS) / 1000) })}.rcb_sig_${Date.now()}`;
};

const getSavedAuth = () => {
  try {
    return JSON.parse(localStorage.getItem("rcbAuthSession")) || emptyAuth;
  } catch {
    return emptyAuth;
  }
};

const authSlice = createSlice({
  name: "auth",
  initialState: getSavedAuth(),
  reducers: {
    loginSuccess: (state, { payload: { name, email, role } }) => {
      state.user = { name, email, role };
      state.token = createMockJwt(email, role);
      state.expiresAt = Date.now() + SESSION_MS;
    },
    refreshSession: (state) => {
      if (!state.user) return;
      state.token = createMockJwt(state.user.email, state.user.role);
      state.expiresAt = Date.now() + SESSION_MS;
    },
    logoutUser: () => emptyAuth
  }
});

export const { loginSuccess, refreshSession, logoutUser } = authSlice.actions;
export default authSlice.reducer;