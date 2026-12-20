"use client";

import React, { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { TableContainer } from "@/components/ui/table-loader";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { getAdminAccountsAction } from "@/actions/admin";
import type { AdminAccountItem, AdminAccountsSummary } from "@/types/api";
import { formatServerCode, compareServerIds } from "@/lib/utils";
import { extractPaginatedResult } from "./types";
import { AdminPagination } from "./pagination";
import { AccountRedemptionsDialog } from "./account-redemptions-dialog";
import { AccountCheckinsDialog } from "./account-checkins-dialog";
import { AccountPaymentsDialog } from "./account-payments-dialog";
import { AccountProDialog } from "./account-pro-dialog";
import {
  AccountsToolbar,
  type AccountSortByValue,
  type ActivityFilterValue,
  type PlanFilterValue,
} from "./accounts-toolbar";
import { AccountsTable } from "./accounts-table";
import { AccountsMobileList } from "./accounts-mobile-list";

interface TabAccountsProps {
  accounts: AdminAccountItem[];
  initialSummary?: AdminAccountsSummary;
  onToggle: (
    accountId: string,
    key: "auto_redeem" | "auto_checkin",
    currentVal: boolean
  ) => Promise<void>;
  updatingId: string | null;
  refreshSignal?: number;
  onSummaryChange?: (summary: AdminAccountsSummary) => void;
  accCountryFilter?: string;
  setAccCountryFilter?: (val: string) => void;
  accSpenderTierFilter?: string;
  setAccSpenderTierFilter?: (val: string) => void;
  onOpenAccountPayments?: (acc: AdminAccountItem) => void;
  onProChanged?: () => void;
}

export function TabAccounts({
  accounts,
  initialSummary,
  onToggle,
  updatingId,
  refreshSignal,
  onSummaryChange,
  accCountryFilter,
  setAccCountryFilter,
  accSpenderTierFilter,
  setAccSpenderTierFilter,
  onOpenAccountPayments,
  onProChanged,
}: TabAccountsProps) {
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const [items, setItems] = useState<AdminAccountItem[]>(accounts);
  const [summary, setSummary] = useState<AdminAccountsSummary | undefined>(initialSummary);
  const [totalItems, setTotalItems] = useState<number>(
    initialSummary?.total_accounts ?? accounts.length
  );
  const [isServerPaginated, setIsServerPaginated] = useState<boolean>(Boolean(initialSummary));
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterPlan, setFilterPlan] = useState<PlanFilterValue>("ALL");
  const [filterServer, setFilterServer] = useState<string>("ALL");
  const [filterToken, setFilterToken] = useState<string>("ALL");
  const [filterActivityStatus, setFilterActivityStatus] =
    useState<ActivityFilterValue>("ALL");
  const [localCountryFilter, setLocalCountryFilter] = useState<string>("ALL");
  const [localTierFilter, setLocalTierFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<AccountSortByValue>("DEFAULT");
  const [copiedUid, setCopiedUid] = useState<string | null>(null);
  const [isTableLoading, setIsTableLoading] = useState(false);

  const filterCountry = accCountryFilter ?? localCountryFilter;
  const setFilterCountry = setAccCountryFilter ?? setLocalCountryFilter;
  const filterSpenderTier = accSpenderTierFilter ?? localTierFilter;
  const setFilterSpenderTier = setAccSpenderTierFilter ?? setLocalTierFilter;

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const isFirstRenderRef = React.useRef(true);
  const prevRefreshSignalRef = React.useRef(refreshSignal);
  const requestIdRef = React.useRef(0);

  React.useEffect(() => {
    setItems((prev) => {
      if (!isServerPaginated && prev.length === accounts.length) {
        return accounts;
      }
      const map = new Map(accounts.map((a) => [a.id, a]));
      return prev.map((item) => map.get(item.id) ?? item);
    });
  }, [accounts, isServerPaginated]);

  React.useEffect(() => {
    if (initialSummary) {
      setSummary(initialSummary);
    }
  }, [initialSummary]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchServerAccounts = React.useCallback(async () => {
    if (typeof getAdminAccountsAction !== "function") return;
    const reqId = ++requestIdRef.current;
    try {
      setIsTableLoading(true);
      const res = await getAdminAccountsAction({
        page: currentPage,
        limit: pageSize,
        search: debouncedSearch || undefined,
        plan: filterPlan !== "ALL" ? filterPlan : undefined,
        server_id: filterServer !== "ALL" ? filterServer : undefined,
        country: filterCountry !== "ALL" ? filterCountry : undefined,
        spender_tier: filterSpenderTier !== "ALL" ? filterSpenderTier : undefined,
        token_status: filterToken !== "ALL" ? filterToken : undefined,
        activity_status: filterActivityStatus !== "ALL" ? filterActivityStatus : undefined,
        sort_by: sortBy !== "DEFAULT" ? sortBy : undefined,
      });
      if (reqId !== requestIdRef.current) return;
      if (res?.success && res.data) {
        const norm = extractPaginatedResult(res.data, currentPage, pageSize);
        if (!norm.isServerPaginated && norm.items.length === 0 && accounts.length > 0) {
          return;
        }
        setItems(norm.items);
        setTotalItems(norm.total);
        setIsServerPaginated(norm.isServerPaginated);
        if (norm.summary) {
          setSummary(norm.summary);
          onSummaryChange?.(norm.summary);
        }
      }
    } catch {
      // Keep existing items in memory on error
    } finally {
      if (reqId === requestIdRef.current) {
        setIsTableLoading(false);
      }
    }
  }, [
    currentPage,
    pageSize,
    debouncedSearch,
    filterPlan,
    filterServer,
    filterCountry,
    filterSpenderTier,
    filterToken,
    filterActivityStatus,
    sortBy,
    accounts.length,
    onSummaryChange,
  ]);

  React.useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      if (accounts.length > 0) {
        return;
      }
    }
    void fetchServerAccounts();
  }, [fetchServerAccounts, accounts.length]);

  React.useEffect(() => {
    if (refreshSignal !== undefined && refreshSignal !== prevRefreshSignalRef.current) {
      prevRefreshSignalRef.current = refreshSignal;
      void fetchServerAccounts();
    }
  }, [refreshSignal, fetchServerAccounts]);

  const [selectedAccountForRedemptions, setSelectedAccountForRedemptions] =
    useState<AdminAccountItem | null>(null);
  const [isRedemptionsOpen, setIsRedemptionsOpen] = useState(false);
  const [selectedAccountForCheckins, setSelectedAccountForCheckins] =
    useState<AdminAccountItem | null>(null);
  const [isCheckinsOpen, setIsCheckinsOpen] = useState(false);
  const [selectedAccountForPayments, setSelectedAccountForPayments] =
    useState<AdminAccountItem | null>(null);
  const [isPaymentsOpen, setIsPaymentsOpen] = useState(false);
  const [selectedAccountForPro, setSelectedAccountForPro] =
    useState<AdminAccountItem | null>(null);
  const [isProDialogOpen, setIsProDialogOpen] = useState(false);

  const openPaymentsDialog = (acc: AdminAccountItem) => {
    if (onOpenAccountPayments) {
      onOpenAccountPayments(acc);
      return;
    }
    setSelectedAccountForPayments(acc);
    setIsPaymentsOpen(true);
  };

  const uniqueServers = useMemo(() => {
    return Array.from(
      new Set([
        ...(summary?.servers || []),
        ...accounts.map((a) => a.server_id).filter(Boolean),
        ...items.map((a) => a.server_id).filter(Boolean),
      ])
    ).sort(compareServerIds);
  }, [summary, accounts, items]);

  const uniqueCountries = useMemo(() => {
    return Array.from(
      new Set([
        "VN",
        "PH",
        "US",
        "TW",
        "SG",
        "ID",
        ...accounts.map((a) => a.country).filter((c): c is string => Boolean(c && c !== "UNKNOWN")),
        ...items.map((a) => a.country).filter((c): c is string => Boolean(c && c !== "UNKNOWN")),
      ])
    ).sort();
  }, [accounts, items]);

  const handleCopyUid = (uid: string) => {
    navigator.clipboard.writeText(uid);
    setCopiedUid(uid);
    toast({
      title: "Đã sao chép UID",
      description: `UID ${uid} đã được lưu vào clipboard`,
    });
    setTimeout(() => setCopiedUid(null), 2000);
  };

  const handleCopyPageUids = () => {
    const uids = items.map((a) => a.uid).join("\n");
    navigator.clipboard.writeText(uids);
    toast({
      title: "Đã sao chép danh sách UID",
      description: `Đã sao chép ${items.length} UID trên trang hiện tại vào clipboard`,
    });
  };

  const handleLocalToggle = async (
    accountId: string,
    key: "auto_redeem" | "auto_checkin",
    currentVal: boolean
  ) => {
    const newVal = !currentVal;
    setItems((prev) =>
      prev.map((acc) => (acc.id === accountId ? { ...acc, [key]: newVal } : acc))
    );
    await onToggle(accountId, key, currentVal);
  };

  const handleResetAllFilters = () => {
    setSearch("");
    setFilterPlan("ALL");
    setFilterServer("ALL");
    setFilterCountry("ALL");
    setFilterSpenderTier("ALL");
    setFilterToken("ALL");
    setFilterActivityStatus("ALL");
    setCurrentPage(1);
  };

  const filteredAccounts = useMemo(() => {
    const q = search.toLowerCase();
    const list = items.filter((acc) => {
      const matchesSearch =
        acc.uid.toLowerCase().includes(q) ||
        acc.nickname.toLowerCase().includes(q) ||
        acc.server_id.toLowerCase().includes(q) ||
        formatServerCode(acc.server_id).toLowerCase().includes(q);

      const matchesPlan =
        filterPlan === "ALL" ||
        (filterPlan === "PRO" && acc.active_plan === "PRO") ||
        (filterPlan === "FREE" && acc.active_plan !== "PRO");

      const matchesServer =
        filterServer === "ALL" ||
        acc.server_id === filterServer ||
        formatServerCode(acc.server_id) === formatServerCode(filterServer);

      const matchesCountry =
        filterCountry === "ALL" || (acc.country || "UNKNOWN") === filterCountry;

      const matchesTier =
        filterSpenderTier === "ALL" || (acc.spender_tier || "F2P") === filterSpenderTier;

      const matchesToken =
        filterToken === "ALL" ||
        (filterToken === "HEALTHY" &&
          (acc.token_status === "VALID" || acc.token_status === "READY")) ||
        (filterToken === "VALID" && acc.token_status === "VALID") ||
        (filterToken === "READY" && acc.token_status === "READY") ||
        (filterToken === "EXPIRED" &&
          acc.token_status !== "VALID" &&
          acc.token_status !== "READY");

      const effectiveActivity =
        acc.active_plan === "PRO" || acc.keepalive_exempt
          ? "ACTIVE"
          : (acc.activity_status ?? "ACTIVE");
      const matchesActivity =
        filterActivityStatus === "ALL" || effectiveActivity === filterActivityStatus;

      return (
        matchesSearch &&
        matchesPlan &&
        matchesServer &&
        matchesCountry &&
        matchesTier &&
        matchesToken &&
        matchesActivity
      );
    });

    if (sortBy === "DEFAULT") return list;

    return [...list].sort((a, b) => {
      if (sortBy === "MOST_SPENT") {
        return (b.total_spent_vnd_est ?? 0) - (a.total_spent_vnd_est ?? 0);
      } else if (sortBy === "SPENT_30D") {
        return (b.spent_last_30d_vnd_est ?? 0) - (a.spent_last_30d_vnd_est ?? 0);
      } else if (sortBy === "LAST_ACTIVE") {
        const activeA = a.last_web_active_at ? new Date(a.last_web_active_at).getTime() : 0;
        const activeB = b.last_web_active_at ? new Date(b.last_web_active_at).getTime() : 0;
        if (activeA !== activeB) return activeB - activeA;
      } else if (sortBy === "PRO_FIRST") {
        if (a.active_plan === "PRO" && b.active_plan !== "PRO") return -1;
        if (a.active_plan !== "PRO" && b.active_plan === "PRO") return 1;
      } else if (sortBy === "NAME") {
        return (a.nickname || "").localeCompare(b.nickname || "");
      } else if (sortBy === "SERVER") {
        return compareServerIds(a.server_id, b.server_id);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [
    items,
    search,
    filterPlan,
    filterServer,
    filterCountry,
    filterSpenderTier,
    filterToken,
    filterActivityStatus,
    sortBy,
  ]);

  const isPendingClientFilter = search.trim() !== debouncedSearch;
  const effectiveTotalItems =
    isServerPaginated && !isPendingClientFilter ? totalItems : filteredAccounts.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotalItems / pageSize));
  const paginatedAccounts = useMemo(() => {
    if (isServerPaginated) return filteredAccounts;
    const start = (currentPage - 1) * pageSize;
    return filteredAccounts.slice(start, start + pageSize);
  }, [filteredAccounts, isServerPaginated, currentPage, pageSize]);

  const totalAccountsInDb =
    summary?.total_accounts ?? Math.max(effectiveTotalItems, accounts.length);

  return (
    <Card className="border border-border/60 bg-card/85 backdrop-blur-md rounded-2xl overflow-hidden shadow-lg">
      <AccountsToolbar
        totalAccountsInDb={totalAccountsInDb}
        effectiveTotalItems={effectiveTotalItems}
        itemsCount={items.length}
        summary={summary}
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setCurrentPage(1);
        }}
        filterPlan={filterPlan}
        onFilterPlanChange={(val) => {
          setFilterPlan(val);
          setCurrentPage(1);
        }}
        filterActivityStatus={filterActivityStatus}
        onFilterActivityStatusChange={(val) => {
          setFilterActivityStatus(val);
          setCurrentPage(1);
        }}
        sortBy={sortBy}
        onSortByChange={(val) => {
          setSortBy(val);
          setCurrentPage(1);
        }}
        filterServer={filterServer}
        onFilterServerChange={(val) => {
          setFilterServer(val);
          setCurrentPage(1);
        }}
        filterCountry={filterCountry}
        onFilterCountryChange={(val) => {
          setFilterCountry(val);
          setCurrentPage(1);
        }}
        filterSpenderTier={filterSpenderTier}
        onFilterSpenderTierChange={(val) => {
          setFilterSpenderTier(val);
          setCurrentPage(1);
        }}
        filterToken={filterToken}
        onFilterTokenChange={(val) => {
          setFilterToken(val);
          setCurrentPage(1);
        }}
        uniqueServers={uniqueServers}
        uniqueCountries={uniqueCountries}
        onCopyPageUids={handleCopyPageUids}
        onResetAllFilters={handleResetAllFilters}
      />

      <CardContent className="p-0">
        <TableContainer
          isOverlayLoading={isTableLoading && paginatedAccounts.length > 0}
          overlayLabel="Đang nạp dữ liệu tài khoản..."
          className="border-0 rounded-none"
        >
          {isMobile ? (
            <AccountsMobileList
              accounts={paginatedAccounts}
              copiedUid={copiedUid}
              updatingId={updatingId}
              onCopyUid={handleCopyUid}
              onToggle={handleLocalToggle}
              onOpenRedemptions={(acc) => {
                setSelectedAccountForRedemptions(acc);
                setIsRedemptionsOpen(true);
              }}
              onOpenPayments={openPaymentsDialog}
              onOpenCheckins={(acc) => {
                setSelectedAccountForCheckins(acc);
                setIsCheckinsOpen(true);
              }}
              onOpenPro={(acc) => {
                setSelectedAccountForPro(acc);
                setIsProDialogOpen(true);
              }}
              onClearFilters={handleResetAllFilters}
            />
          ) : (
            <AccountsTable
              accounts={paginatedAccounts}
              isTableLoading={isTableLoading}
              pageSize={pageSize}
              copiedUid={copiedUid}
              updatingId={updatingId}
              onCopyUid={handleCopyUid}
              onToggle={handleLocalToggle}
              onOpenRedemptions={(acc) => {
                setSelectedAccountForRedemptions(acc);
                setIsRedemptionsOpen(true);
              }}
              onOpenPayments={openPaymentsDialog}
              onOpenCheckins={(acc) => {
                setSelectedAccountForCheckins(acc);
                setIsCheckinsOpen(true);
              }}
              onOpenPro={(acc) => {
                setSelectedAccountForPro(acc);
                setIsProDialogOpen(true);
              }}
              onClearFilters={handleResetAllFilters}
            />
          )}
        </TableContainer>

        <AdminPagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={effectiveTotalItems}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </CardContent>

      <AccountRedemptionsDialog
        account={selectedAccountForRedemptions}
        open={isRedemptionsOpen}
        onOpenChange={(open) => {
          setIsRedemptionsOpen(open);
          if (!open) setSelectedAccountForRedemptions(null);
        }}
      />

      {!onOpenAccountPayments && (
        <AccountPaymentsDialog
          account={selectedAccountForPayments}
          open={isPaymentsOpen}
          onOpenChange={(open) => {
            setIsPaymentsOpen(open);
            if (!open) setSelectedAccountForPayments(null);
          }}
        />
      )}

      <AccountCheckinsDialog
        account={selectedAccountForCheckins}
        open={isCheckinsOpen}
        onOpenChange={(open) => {
          setIsCheckinsOpen(open);
          if (!open) setSelectedAccountForCheckins(null);
        }}
      />

      <AccountProDialog
        account={selectedAccountForPro}
        open={isProDialogOpen}
        onOpenChange={(open) => {
          setIsProDialogOpen(open);
          if (!open) setSelectedAccountForPro(null);
        }}
        onSuccess={() => {
          void fetchServerAccounts();
          onProChanged?.();
        }}
      />
    </Card>
  );
}
