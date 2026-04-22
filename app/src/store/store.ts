// ABOUTME: Redux store with RTK Query API slice.
// ABOUTME: No persistence — domain data lives in SQLite on the server.

import { configureStore } from '@reduxjs/toolkit'
import { apiSlice } from '../core/api'

export const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
