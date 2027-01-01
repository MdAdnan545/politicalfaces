import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_BASE_URL || "";

export function usePublicData(path) {
  const [result, setResult] = useState({ items: [], loading: true, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/public/${path}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok)
          throw new Error(`The directory service returned ${response.status}.`);
        return response.json();
      })
      .then((items) => setResult({ items, loading: false, error: "" }))
      .catch((error) => {
        if (error.name !== "AbortError")
          setResult({
            items: [],
            loading: false,
            error:
              "We could not load this information right now. Please try again in a moment.",
          });
      });
    return () => controller.abort();
  }, [path]);
  return result;
}
export default usePublicData;
