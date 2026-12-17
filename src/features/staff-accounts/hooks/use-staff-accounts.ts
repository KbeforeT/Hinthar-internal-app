"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createStaffAccount,
  fetchStaffAccounts,
  inviteStaffAccount,
  resendStaffInvite,
  resetStaffAccountPassword,
  toggleStaffAccountStatus,
  type AssignableStaffRole,
  type StaffAccountRow,
} from "../services/staff-accounts.service";

export function useStaffAccounts() {
  const [staff, setStaff] = useState<StaffAccountRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchStaffAccounts();
      setStaff(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load accounts");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const list = await fetchStaffAccounts();
        if (!active) return;
        setStaff(list);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load accounts");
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
      role: AssignableStaffRole;
    }) => {
      await createStaffAccount(input);
      await reload();
    },
    [reload]
  );

  const invite = useCallback(
    async (input: {
      name: string;
      email: string;
      role: AssignableStaffRole;
    }) => {
      const result = await inviteStaffAccount(input);
      await reload();
      return result;
    },
    [reload]
  );

  const setStatus = useCallback(
    async (id: number, isActive: boolean) => {
      await toggleStaffAccountStatus(id, isActive);
      await reload();
    },
    [reload]
  );

  const resendInvite = useCallback(async (id: number) => {
    return resendStaffInvite(id);
  }, []);

  const resetPassword = useCallback(async (id: number, newPassword: string) => {
    await resetStaffAccountPassword(id, newPassword);
  }, []);

  return { staff, loading, error, reload, create, invite, resendInvite, setStatus, resetPassword };
}
