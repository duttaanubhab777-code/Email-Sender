import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import { api, tagsForPath } from "./api";

export const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer },
    middleware: getDefault => getDefault().concat(api.middleware)
});

// Refetch when the tab regains focus or the network comes back.
setupListeners(store.dispatch);

// Every successful write (see services/api.js) marks the related data stale.
window.addEventListener("es:mutated", e => {
    const tags = tagsForPath(e.detail);
    if (tags.length) store.dispatch(api.util.invalidateTags(tags));
});

// Cached data must never leak from one account to the next.
export const clearCache = () => store.dispatch(api.util.resetApiState());
