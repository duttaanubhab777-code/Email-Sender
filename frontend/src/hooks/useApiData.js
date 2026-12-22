import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { api } from "../store/api";

// Cached query with the { data, loading, error, reload, setData } shape the pages expect.
export default function useApiData(name, arg, options) {
    const dispatch = useDispatch();
    const { data = null, error, isFetching, refetch } = api.endpoints[name].useQuery(arg, options);

    // `arg` is often a new object each render; updateQueryData matches it by value.
    const setData = useCallback(
        updater =>
            dispatch(
                api.util.updateQueryData(name, arg, draft =>
                    typeof updater === "function" ? updater(draft) : updater
                )
            ),
        [dispatch, name, arg]
    );

    return {
        data,
        loading: isFetching,
        error: isFetching ? "" : (error?.message ?? ""),
        reload: refetch,
        setData
    };
}
