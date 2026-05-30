"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { fetchJson } from "./fetcher";
import { getChronoxSocket } from "./socket-client";
export function useRealtimeResource<T>(
  url: string | null,
  dependencies: Array<string | number> = [],
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(url));
  const [error, setError] = useState<string | null>(null);
  const dependencyKey = dependencies.join("|");

  const load = useCallback(async (showLoading = true) => {
    if (!url) {
      return;
    }

    try {
      if (showLoading) {
        setIsLoading(true);
      }
      setError(null);
      const nextData = await fetchJson<T>(url);
      startTransition(() => {
        setData(nextData);
        setIsLoading(false);
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unknown error");
      setIsLoading(false);
    }
  }, [url]);

  useEffect(() => {
    if (!url) {
      return;
    }

    const timer = window.setTimeout(() => {
      void load(true);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [load, url, dependencyKey]);

  useEffect(() => {
    if (!url) {
      return;
    }

    const socket = getChronoxSocket();
    const refresh = () => {
      void load(false);
    };

    socket.on("chronox:event", refresh);
    return () => {
      socket.off("chronox:event", refresh);
    };
  }, [load, url]);

  return {
    data,
    error,
    isLoading,
    refresh: async () => {
      await load();
    },
  };
}
