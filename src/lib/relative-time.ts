export function formatRelativeTimeVi(
  value: string | Date | null | undefined,
  now: Date = new Date()
): string {
  if (!value) return "Chưa ghi nhận";
  const date = value instanceof Date ? value : new Date(value);
  const ms = date.getTime();
  if (Number.isNaN(ms)) return "Chưa ghi nhận";

  const diffSec = Math.max(0, Math.floor((now.getTime() - ms) / 1000));
  if (diffSec < 60) return "Vừa xong";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} ngày trước`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths} tháng trước`;
}

export function formatRemainingDaysVi(
  expiresAt: string | Date | null | undefined,
  now: Date = new Date()
): string | null {
  if (!expiresAt) return null;
  const date = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
  const ms = date.getTime();
  if (Number.isNaN(ms)) return null;

  const diffMs = ms - now.getTime();
  if (diffMs <= 0) return "Đã quá hạn";
  const days = Math.ceil(diffMs / 86_400_000);
  return `Còn ${days} ngày`;
}
