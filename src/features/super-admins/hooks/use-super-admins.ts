"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createSuperAdminAccount,
  fetchSuperAdmins,
  toggleSuperAdminStatus,
  type SuperAdminRow,
} from "../services/super-admins.service";

export function useSuperAdmins() {
  const [superAdmins, setSuperAdmins] = useState<SuperAdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchSuperAdmins();
      setSuperAdmins(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Super Admins");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const list = await fetchSuperAdmins();
        if (!active) return;
        setSuperAdmins(list);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load Super Admins");
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialLoad();
    return () => {
      active = false;
    };
  }, []);

  const create = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      currentPassword: string;
    }) => {
      await createSuperAdminAccount(input);
      await reload();
    },
    [reload]
  );

  const setStatus = useCallback(
    async (id: number, isActive: boolean) => {
      await toggleSuperAdminStatus(id, isActive);
      await reload();
    },
    [reload]
  );

  return { superAdmins, loading, error, reload, create, setStatus };
}
