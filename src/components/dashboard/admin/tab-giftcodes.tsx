"use client";

import React, { useState, useMemo } from "react";
import {
  AlertTriangle,
  Search,
  Users,
  Sparkles,
  Zap,
  RotateCcw,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  getAdminGiftcodesAction,
  createAdminGiftcodeAction,
  verifyAdminGiftcodeAction,
  getAdminGiftcodeReceiversAction,
} from "@/actions/admin";
import {
  extractPaginatedResult,
  type AdminGiftCode,
  type AdminGiftcodesSummary,
  type GiftCodeReceiver,
} from "./types";
import { EditGiftcodeDialog } from "./edit-giftcode-dialog";
import { GiftcodesToolbar, type GiftcodeFilterStatus } from "./giftcodes-toolbar";
import { GiftcodesTable } from "./giftcodes-table";
import { GiftcodesMobileList } from "./giftcodes-mobile-list";
import { AccountAvatar } from "./account-avatar";
import { ServerTag } from "./server-tag";
import { AdminPagination } from "./pagination";
import { formatServerCode } from "@/lib/utils";
import { formatLocalizedDate, formatLocalizedTimeWithTz } from "@/lib/timezone";
import { TableSkeletonRows, TableContainer } from "@/components/ui/table-loader";

interface TabGiftcodesProps {
  refreshSignal?: number;
}

export function TabGiftcodes({ refreshSignal }: TabGiftcodesProps = {}) {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [giftCodes, setGiftCodes] = useState<AdminGiftCode[]>([]);
  const [summary, setSummary] = useState<AdminGiftcodesSummary | undefined>(undefined);
  const [totalCodes, setTotalCodes] = useState(0);
  const [isServerPaginated, setIsServerPaginated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<GiftcodeFilterStatus>("ALL");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const requestIdRef = React.useRef(0);
  const prevRefreshSignalRef = React.useRef(refreshSignal);

  // Debounce search (300ms)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Add Dialog State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newSource, setNewSource] = useState("Discord Bot");
  const [newValidTo, setNewValidTo] = useState("");
  const [newRewards, setNewRewards] = useState("");
  const [autoTrigger, setAutoTrigger] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Dialog State
  const [selectedCodeForEdit, setSelectedCodeForEdit] = useState<AdminGiftCode | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const handleOpenEdit = (item: AdminGiftCode) => {
    setSelectedCodeForEdit(item);
    setIsEditOpen(true);
  };

  const handleSuccessEdit = (updated: AdminGiftCode) => {
    setGiftCodes((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  // Receivers Modal State
  const [selectedCodeForReceivers, setSelectedCodeForReceivers] =
    useState<AdminGiftCode | null>(null);
  const [receiverSearch, setReceiverSearch] = useState("");
  const [debouncedReceiverSearch, setDebouncedReceiverSearch] = useState("");
  const [receiverStatusFilter, setReceiverStatusFilter] = useState<"ALL" | "SUCCESS" | "FAILED">(
    "ALL"
  );
  const [receiverPage, setReceiverPage] = useState(1);
  const [receiverPageSize, setReceiverPageSize] = useState(20);
  const [receiverTotalItems, setReceiverTotalItems] = useState(0);
  const [receiverIsServerPaginated, setReceiverIsServerPaginated] = useState(false);
  const [receiversData, setReceiversData] = useState<Record<string, GiftCodeReceiver[]>>({});
  const [receiversLoading, setReceiversLoading] = useState(false);
  const [receiversError, setReceiversError] = useState<string | null>(null);
  const receiverRequestIdRef = React.useRef(0);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedReceiverSearch(receiverSearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [receiverSearch]);

  // Testing Code Loading Map
  const [checkingCodeId, setCheckingCodeId] = useState<string | null>(null);

  // Fetch giftcodes when pagination/search/filter changes
  const fetchCodes = React.useCallback(async () => {
    const reqId = ++requestIdRef.current;
    try {
      setIsLoading(true);
      setLoadError(null);
      const res = await getAdminGiftcodesAction({
        page: currentPage,
        limit: pageSize,
        status: filterStatus !== "ALL" ? filterStatus : undefined,
        search: debouncedSearch || undefined,
      });
      if (reqId !== requestIdRef.current) return;
      if (res.success && res.data) {
        const norm = extractPaginatedResult(res.data, currentPage, pageSize);
        setGiftCodes(norm.items);
        setTotalCodes(norm.total);
        setIsServerPaginated(norm.isServerPaginated);
        if (norm.summary) {
          setSummary(norm.summary);
        }
      } else {
        setLoadError(res.error?.message || "Không thể tải danh sách Giftcode từ máy chủ.");
      }
    } catch {
      if (reqId === requestIdRef.current) {
        setLoadError("Lỗi kết nối khi tải danh sách Giftcode.");
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, [currentPage, pageSize, filterStatus, debouncedSearch]);

  React.useEffect(() => {
    void fetchCodes();
  }, [fetchCodes]);

  React.useEffect(() => {
    if (refreshSignal !== undefined && refreshSignal !== prevRefreshSignalRef.current) {
      prevRefreshSignalRef.current = refreshSignal;
      void fetchCodes();
    }
  }, [refreshSignal, fetchCodes]);

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText?.(code)?.catch(() => {});
    setCopiedCode(code);
    toast({
      title: "Đã sao chép mã Giftcode",
      description: `Mã ${code} đã sẵn sàng để dán`,
    });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Expiration presets
  const handleSetPresetExpiry = (days: number | "endOfMonth" | "forever") => {
    if (days === "forever") {
      setNewValidTo("");
      return;
    }
    const d = new Date();
    if (days === "endOfMonth") {
      d.setMonth(d.getMonth() + 1, 0);
    } else {
      d.setDate(d.getDate() + days);
    }
    setNewValidTo(d.toISOString().split("T")[0]);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const codeClean = newCode.trim().replace(/[^a-zA-Z0-9_-]/g, "");
    if (!codeClean) {
      toast({
        variant: "destructive",
        title: "Thiếu thông tin",
        description: "Vui lòng nhập mã Giftcode hợp lệ",
      });
      return;
    }

    if (giftCodes.some((c) => c.code.toLowerCase() === codeClean.toLowerCase())) {
      toast({
        variant: "destructive",
        title: "Mã đã tồn tại",
        description: `Mã Giftcode ${codeClean} đã có sẵn trong danh sách hệ thống.`,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createAdminGiftcodeAction({
        code: codeClean,
        source: newSource,
        valid_to: newValidTo ? new Date(newValidTo).toISOString() : null,
        rewards: newRewards.trim() || undefined,
        is_public: true,
      });

      if (res.success && res.data) {
        setGiftCodes((prev) => [res.data!, ...prev]);
        setTotalCodes((prev) => prev + 1);
        setSummary((prev) =>
          prev
            ? {
                total_codes: prev.total_codes + 1,
                active_codes_count: prev.active_codes_count + 1,
              }
            : prev
        );
        toast({
          title: "Thêm Giftcode thành công",
          description: `Mã ${codeClean} đã được thêm vào hệ thống và kích hoạt cho toàn bộ bot.`,
        });
        setIsAddOpen(false);
        setNewCode("");
        setNewValidTo("");
        setNewRewards("");
      } else {
        toast({
          variant: "destructive",
          title: "Không thể thêm Giftcode",
          description:
            res.error?.message || "Dữ liệu không hợp lệ, mã đã tồn tại hoặc lỗi kết nối.",
        });
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Lỗi kết nối",
        description: "Không thể thêm giftcode vào hệ thống backend",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchReceiversForCode = React.useCallback(
    async (
      code: string,
      page: number,
      limit: number,
      searchQuery: string,
      statusQuery: "ALL" | "SUCCESS" | "FAILED"
    ) => {
      const reqId = ++receiverRequestIdRef.current;
      setReceiversLoading(true);
      setReceiversError(null);
      try {
        const res = await getAdminGiftcodeReceiversAction(code, {
          page,
          limit,
          search: searchQuery || undefined,
          status: statusQuery !== "ALL" ? statusQuery : undefined,
        });
        if (reqId !== receiverRequestIdRef.current) return;
        if (res.success && res.data) {
          const norm = extractPaginatedResult(res.data, page, limit);
          setReceiversData((prev) => ({ ...prev, [code]: norm.items }));
          setReceiverTotalItems(norm.total);
          setReceiverIsServerPaginated(norm.isServerPaginated);
        } else {
          setReceiversError(
            res.error?.message || "Không thể tải danh sách người nhận từ máy chủ."
          );
        }
      } catch {
        if (reqId === receiverRequestIdRef.current) {
          setReceiversError("Lỗi kết nối khi tải danh sách người nhận mã.");
        }
      } finally {
        if (reqId === receiverRequestIdRef.current) {
          setReceiversLoading(false);
        }
      }
    },
    []
  );

  React.useEffect(() => {
    if (!selectedCodeForReceivers) return;
    void fetchReceiversForCode(
      selectedCodeForReceivers.code,
      receiverPage,
      receiverPageSize,
      debouncedReceiverSearch,
      receiverStatusFilter
    );
  }, [
    selectedCodeForReceivers,
    receiverPage,
    receiverPageSize,
    debouncedReceiverSearch,
    receiverStatusFilter,
    fetchReceiversForCode,
  ]);

  const handleOpenReceivers = (item: AdminGiftCode) => {
    setReceiverPage(1);
    setReceiverSearch("");
    setDebouncedReceiverSearch("");
    setReceiverStatusFilter("ALL");
    setReceiversError(null);
    setSelectedCodeForReceivers(item);
  };

  const handleCheckCode = async (item: AdminGiftCode) => {
    if (checkingCodeId) return;
    setCheckingCodeId(item.id);
    try {
      const res = await verifyAdminGiftcodeAction(item.id);
      if (res.success && res.data) {
        const { status: newStatus, game_status, message } = res.data;
        const wasValid = item.status === "VALID";
        const isNowValid = newStatus === "VALID";
        setGiftCodes((prev) =>
          prev.map((c) => (c.id === item.id ? { ...c, status: newStatus } : c))
        );
        if (wasValid !== isNowValid) {
          setSummary((prev) =>
            prev
              ? {
                  ...prev,
                  active_codes_count: Math.max(
                    0,
                    prev.active_codes_count + (isNowValid ? 1 : -1)
                  ),
                }
              : prev
          );
        }
        toast({
          variant:
            game_status === "EXPIRED" || game_status === "NOT_FOUND"
              ? "destructive"
              : "default",
          title: `Kiểm tra mã: ${item.code}`,
          description: message,
        });
      } else {
        toast({
          variant: "destructive",
          title: `Kiểm tra mã: ${item.code}`,
          description:
            res.error?.message ||
            "Không thể kiểm tra trạng thái mã trên máy chủ game.",
        });
      }
    } catch {
      toast({
        variant: "destructive",
        title: `Kiểm tra mã: ${item.code}`,
        description: "Lỗi kết nối khi kiểm tra trạng thái mã trên game.",
      });
    } finally {
      setCheckingCodeId(null);
    }
  };

  const filteredCodes = useMemo(() => {
    const q = search.toLowerCase();
    return giftCodes.filter((item) => {
      const matchesSearch =
        item.code.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        (item.rewards && item.rewards.toLowerCase().includes(q));

      const matchesStatus = filterStatus === "ALL" || item.status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [giftCodes, search, filterStatus]);

  const isPendingClientFilter = search.trim() !== debouncedSearch;
  const effectiveTotalCodes =
    isServerPaginated && !isPendingClientFilter ? totalCodes : filteredCodes.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotalCodes / pageSize));
  const paginatedCodes = useMemo(() => {
    if (isServerPaginated) return filteredCodes;
    const start = (currentPage - 1) * pageSize;
    return filteredCodes.slice(start, start + pageSize);
  }, [filteredCodes, isServerPaginated, currentPage, pageSize]);

  const totalCodesInDb = summary?.total_codes ?? Math.max(effectiveTotalCodes, giftCodes.length);

  const currentReceivers: GiftCodeReceiver[] = useMemo(() => {
    if (!selectedCodeForReceivers) return [];
    return receiversData[selectedCodeForReceivers.code] ?? [];
  }, [selectedCodeForReceivers, receiversData]);

  const filteredReceivers = useMemo(() => {
    const q = receiverSearch.toLowerCase();
    return currentReceivers.filter((r) => {
      const matchesSearch =
        r.uid.toLowerCase().includes(q) ||
        r.nickname.toLowerCase().includes(q) ||
        r.server_id.toLowerCase().includes(q) ||
        formatServerCode(r.server_id).toLowerCase().includes(q);

      const matchesStatus =
        receiverStatusFilter === "ALL" || r.status === receiverStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [currentReceivers, receiverSearch, receiverStatusFilter]);

  const effectiveReceiverTotal =
    receiverIsServerPaginated && receiverSearch.trim() === debouncedReceiverSearch
      ? receiverTotalItems
      : filteredReceivers.length;
  const receiverTotalPages = Math.max(1, Math.ceil(effectiveReceiverTotal / receiverPageSize));
  const paginatedReceivers = useMemo(() => {
    if (receiverIsServerPaginated) return filteredReceivers;
    const start = (receiverPage - 1) * receiverPageSize;
    return filteredReceivers.slice(start, start + receiverPageSize);
  }, [filteredReceivers, receiverIsServerPaginated, receiverPage, receiverPageSize]);

  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setFilterStatus("ALL");
    setCurrentPage(1);
  };

  return (
    <>
      <Card className="border border-border/60 bg-card/85 backdrop-blur-md rounded-2xl overflow-hidden shadow-lg">
        <GiftcodesToolbar
          effectiveTotalCodes={effectiveTotalCodes}
          totalCodesInDb={totalCodesInDb}
          search={search}
          onSearchChange={(val) => {
            setSearch(val);
            setCurrentPage(1);
          }}
          filterStatus={filterStatus}
          onFilterStatusChange={(status) => {
            setFilterStatus(status);
            setCurrentPage(1);
          }}
          onOpenAdd={() => setIsAddOpen(true)}
        />

        <CardContent className="p-0">
          {loadError ? (
            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-rose-500/10 border-b border-rose-500/20 text-sm">
              <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-bold">Không thể tải dữ liệu Giftcode</div>
                  <div className="text-xs opacity-90">{loadError}</div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void fetchCodes()}
                className="min-h-[44px] sm:min-h-[38px] px-4 text-xs font-bold border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/15 gap-1.5 shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : (
            <TableContainer
              isOverlayLoading={isLoading && paginatedCodes.length > 0}
              overlayLabel="Đang tải dữ liệu Giftcode..."
              className="border-0 rounded-none"
            >
              {isMobile ? (
                <GiftcodesMobileList
                  codes={paginatedCodes}
                  isLoading={isLoading}
                  copiedCode={copiedCode}
                  checkingCodeId={checkingCodeId}
                  onCopyCode={handleCopyCode}
                  onOpenEdit={handleOpenEdit}
                  onOpenReceivers={handleOpenReceivers}
                  onCheckCode={handleCheckCode}
                  onClearFilters={handleClearFilters}
                />
              ) : (
                <GiftcodesTable
                  codes={paginatedCodes}
                  isLoading={isLoading}
                  pageSize={pageSize}
                  copiedCode={copiedCode}
                  checkingCodeId={checkingCodeId}
                  onCopyCode={handleCopyCode}
                  onOpenEdit={handleOpenEdit}
                  onOpenReceivers={handleOpenReceivers}
                  onCheckCode={handleCheckCode}
                  onClearFilters={handleClearFilters}
                />
              )}
            </TableContainer>
          )}

          <AdminPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={effectiveTotalCodes}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        </CardContent>
      </Card>

      {/* Dialog Add New Giftcode */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="w-[calc(100vw-24px)] sm:max-w-md max-h-[92dvh] overflow-y-auto overscroll-y-contain bg-card text-card-foreground border-border/60 p-4 sm:p-6 rounded-2xl">
          <form onSubmit={handleAddSubmit}>
            <DialogHeader className="text-left">
              <DialogTitle className="pr-8 flex items-center gap-2 text-base font-bold font-heading">
                <Sparkles className="h-4 w-4 text-primary shrink-0" />
                <span>Thêm Mã Giftcode Mới</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground font-sans">
                Nhập thông tin mã giftcode phát hiện được. Hệ thống bot sẽ tự động xếp hàng và kích hoạt cho người chơi.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs sm:text-sm">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Mã Giftcode <span className="text-destructive">*</span>
                </label>
                <Input
                  type="text"
                  placeholder="VD: HERO2026, AUTOBOT888..."
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  required
                  className="min-h-[44px] sm:min-h-[40px] font-mono font-bold text-base sm:text-sm bg-background border-border/60"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground block">
                    Nguồn Phát Hiện
                  </label>
                  <select
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-[40px] rounded-md border border-border/60 bg-background px-3 py-2 text-sm sm:text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                  >
                    <option value="Discord Bot">Discord Bot</option>
                    <option value="Facebook Fanpage">Facebook Fanpage</option>
                    <option value="In-game Event">In-game Event</option>
                    <option value="Cộng Đồng">Cộng Đồng (Leaked)</option>
                    <option value="Hệ Thống">Hệ Thống</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-foreground block">
                    Hạn Sử Dụng
                  </label>
                  <Input
                    type="date"
                    value={newValidTo}
                    onChange={(e) => setNewValidTo(e.target.value)}
                    className="min-h-[44px] sm:min-h-[40px] bg-background border-border/60 text-base sm:text-xs"
                  />
                </div>
              </div>

              {/* Expiry Presets */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-muted-foreground font-sans">Chọn nhanh:</span>
                {[
                  { label: "24 Giờ", arg: 1 as const },
                  { label: "3 Ngày", arg: 3 as const },
                  { label: "7 Ngày", arg: 7 as const },
                  { label: "Cuối Tháng", arg: "endOfMonth" as const },
                  { label: "Vĩnh Viễn", arg: "forever" as const },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleSetPresetExpiry(preset.arg)}
                    className="min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs text-muted-foreground hover:text-foreground font-sans transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Phần Thưởng Dự Kiến
                </label>
                <Input
                  type="text"
                  placeholder="VD: 500 Kim Cương, 10 Vé Chiêu Mộ..."
                  value={newRewards}
                  onChange={(e) => setNewRewards(e.target.value)}
                  className="min-h-[44px] sm:min-h-[40px] bg-background border-border/60 text-base sm:text-sm"
                />
              </div>

              {/* Reward suggestions */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-muted-foreground font-sans">Gợi ý:</span>
                {["500 Kim Cương", "10 Vé Chiêu Mộ", "1000 Đá Tăng Bậc", "Rương Vàng"].map(
                  (tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setNewRewards(tag)}
                      className="min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-md bg-muted/60 hover:bg-muted text-xs text-muted-foreground hover:text-foreground font-sans transition-colors cursor-pointer"
                    >
                      {tag}
                    </button>
                  )
                )}
              </div>

              {/* Trigger Auto Redeem switch */}
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border/50 bg-muted/30 cursor-pointer min-h-[52px]">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-amber-500" />
                    <span>Kích hoạt bot nạp mã ngay</span>
                  </div>
                  <div className="text-xs text-muted-foreground font-sans">
                    Tự động đưa mã vào hàng đợi cho toàn bộ tài khoản đang bật săn code
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoTrigger}
                  onChange={(e) => setAutoTrigger(e.target.checked)}
                  className="h-5 w-5 rounded accent-primary cursor-pointer shrink-0"
                />
              </label>
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAddOpen(false)}
                className="border-border/60 text-xs min-h-[44px] sm:min-h-[38px] cursor-pointer"
              >
                Hủy
              </Button>
              <Button
                type="submit"
                loading={isSubmitting}
                loadingText="Đang lưu & kích hoạt..."
                className="bg-primary text-primary-foreground gap-1.5 text-xs font-bold min-h-[44px] sm:min-h-[38px] cursor-pointer"
              >
                Lưu & Kích Hoạt
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog View Receivers */}
      <Dialog
        open={!!selectedCodeForReceivers}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedCodeForReceivers(null);
            setReceiverSearch("");
            setDebouncedReceiverSearch("");
            setReceiverStatusFilter("ALL");
            setReceiverPage(1);
            setReceiversError(null);
          }
        }}
      >
        <DialogContent className="w-[calc(100vw-24px)] sm:max-w-xl bg-card text-card-foreground border-border/60 max-h-[92dvh] flex flex-col gap-0 overflow-hidden p-0 rounded-2xl">
          <DialogHeader className="p-4 pb-3 sm:p-6 sm:pb-3 border-b border-border/50 shrink-0 text-left">
            <DialogTitle className="pr-8 flex items-center gap-2 text-base font-bold font-heading flex-wrap">
              <Users className="h-4 w-4 text-primary shrink-0" />
              <span>Danh Sách Người Nhận Mã:</span>
              <Badge variant="outline" className="font-mono text-primary font-bold text-xs">
                {selectedCodeForReceivers?.code}
              </Badge>
              <Badge variant="secondary" className="text-xs font-mono font-bold ml-auto">
                {effectiveReceiverTotal}/{Math.max(effectiveReceiverTotal, currentReceivers.length)}{" "}
                tài khoản
              </Badge>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground font-sans">
              Chi tiết các tài khoản game đã được bot kích hoạt mã thành công.
            </DialogDescription>
          </DialogHeader>

          {/* Unified Mobile Scrollable Body / Desktop Split Scroll */}
          <div
            data-testid="giftcode-receivers-scroll-body"
            className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-4 py-3 space-y-3 sm:px-6 sm:flex sm:flex-col sm:overflow-hidden"
          >
            {/* Search & Filter inside receivers */}
            <div className="sm:shrink-0 flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Lọc theo UID, nickname, máy chủ..."
                  value={receiverSearch}
                  onChange={(e) => {
                    setReceiverSearch(e.target.value);
                    setReceiverPage(1);
                  }}
                  className="min-h-[44px] sm:min-h-[38px] text-base sm:text-xs pl-9 bg-background border-border/60"
                />
              </div>

              <div className="inline-flex rounded-xl border-0 sm:border sm:border-border/60 p-1 bg-muted/40 text-xs shrink-0 gap-1">
                {(
                  [
                    { id: "ALL", label: "Tất cả", active: "bg-primary text-primary-foreground" },
                    { id: "SUCCESS", label: "Thành công", active: "bg-emerald-600 text-white" },
                    { id: "FAILED", label: "Lỗi", active: "bg-rose-600 text-white" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setReceiverStatusFilter(tab.id);
                      setReceiverPage(1);
                    }}
                    className={`min-h-[44px] sm:min-h-[30px] px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      receiverStatusFilter === tab.id
                        ? `${tab.active} shadow-xs`
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {receiversError ? (
              <div className="py-8 px-4 text-center space-y-3 rounded-xl border-0 sm:border sm:border-rose-500/30 bg-rose-500/10">
                <AlertTriangle className="h-7 w-7 mx-auto text-rose-600 dark:text-rose-400" />
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {receiversError}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (selectedCodeForReceivers) {
                      void fetchReceiversForCode(
                        selectedCodeForReceivers.code,
                        receiverPage,
                        receiverPageSize,
                        debouncedReceiverSearch,
                        receiverStatusFilter
                      );
                    }
                  }}
                  className="min-h-[44px] sm:min-h-[36px] text-xs font-bold gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Thử lại</span>
                </Button>
              </div>
            ) : (
              <TableContainer
                isOverlayLoading={receiversLoading && paginatedReceivers.length > 0}
                overlayLabel="Đang tải danh sách người nhận..."
                className="border-0 sm:border sm:border-border/50 rounded-xl sm:flex-1 sm:min-h-0 sm:flex sm:flex-col"
              >
                <div
                  data-testid="giftcode-receivers-list-scroll"
                  className="sm:flex-1 sm:min-h-0 sm:overflow-y-auto sm:overscroll-y-contain"
                >
                {isMobile ? (
                  <div className="divide-y divide-border/50">
                    {receiversLoading && paginatedReceivers.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground">
                        Đang tải danh sách người nhận...
                      </div>
                    ) : paginatedReceivers.length > 0 ? (
                      paginatedReceivers.map((rec, idx) => (
                        <div
                          key={rec.account_id || rec.id || `${rec.uid}-${idx}`}
                          className="p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <AccountAvatar nickname={rec.nickname} size="sm" />
                              <div className="min-w-0">
                                <div className="font-bold text-foreground truncate text-sm">
                                  {rec.nickname}
                                </div>
                                <div className="font-mono text-xs text-muted-foreground">
                                  {rec.uid}
                                </div>
                              </div>
                            </div>
                            <ServerTag serverId={rec.server_id} />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            {rec.status === "SUCCESS" ? (
                              <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-xs">
                                Thành công
                              </Badge>
                            ) : rec.status === "PENDING" ? (
                              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs">
                                Đang xử lý
                              </Badge>
                            ) : (
                              <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 text-xs">
                                Thất bại
                              </Badge>
                            )}
                            <span className="font-mono text-xs text-muted-foreground">
                              {formatLocalizedTimeWithTz(rec.redeemed_at, "vi", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}{" "}
                              {formatLocalizedDate(rec.redeemed_at, "vi")}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                        Không có tài khoản nào phù hợp
                      </div>
                    )}
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 text-muted-foreground uppercase text-xs tracking-wider border-b border-border/50 sticky top-0 font-heading">
                      <tr>
                        <th className="px-3 py-2.5">Nhân Vật / UID</th>
                        <th className="px-3 py-2.5">Máy Chủ</th>
                        <th className="px-3 py-2.5">Trạng Thái</th>
                        <th className="px-3 py-2.5 text-right">Thời Gian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {receiversLoading && paginatedReceivers.length === 0 ? (
                        <TableSkeletonRows rows={5} columns={4} />
                      ) : paginatedReceivers.length > 0 ? (
                        paginatedReceivers.map((rec, idx) => (
                          <tr
                            key={rec.account_id || rec.id || `${rec.uid}-${idx}`}
                            className="hover:bg-muted/30"
                          >
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <AccountAvatar nickname={rec.nickname} size="sm" />
                                <div className="min-w-0">
                                  <div className="font-bold text-foreground truncate">
                                    {rec.nickname}
                                  </div>
                                  <div className="font-mono text-xs text-muted-foreground">
                                    {rec.uid}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 font-mono">
                              <ServerTag serverId={rec.server_id} />
                            </td>
                            <td className="px-3 py-2.5">
                              {rec.status === "SUCCESS" ? (
                                <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-xs">
                                  Thành công
                                </Badge>
                              ) : rec.status === "PENDING" ? (
                                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs">
                                  Đang xử lý
                                </Badge>
                              ) : (
                                <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 text-xs">
                                  Thất bại
                                </Badge>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-xs text-muted-foreground">
                              {formatLocalizedTimeWithTz(rec.redeemed_at, "vi", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}{" "}
                              {formatLocalizedDate(rec.redeemed_at, "vi")}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="px-3 py-8 text-center text-xs text-muted-foreground">
                            Không có tài khoản nào phù hợp
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
                </div>
              </TableContainer>
            )}
          </div>

          <div className="shrink-0 border-t border-border/40 bg-card px-4 py-2.5 sm:px-6 sm:py-3 space-y-2">
            <AdminPagination
              currentPage={receiverPage}
              totalPages={receiverTotalPages}
              totalItems={effectiveReceiverTotal}
              pageSize={receiverPageSize}
              onPageChange={setReceiverPage}
              onPageSizeChange={(size) => {
                setReceiverPageSize(size);
                setReceiverPage(1);
              }}
              className="px-0 py-0 border-t-0"
            />

            <DialogFooter className="mt-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedCodeForReceivers(null)}
                className="text-xs border-border/60 min-h-[44px] sm:min-h-[36px] cursor-pointer"
              >
                Đóng
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Edit Giftcode */}
      <EditGiftcodeDialog
        isOpen={isEditOpen}
        onOpenChange={(open) => {
          setIsEditOpen(open);
          if (!open) setSelectedCodeForEdit(null);
        }}
        giftCode={selectedCodeForEdit}
        onSuccess={handleSuccessEdit}
      />
    </>
  );
}
