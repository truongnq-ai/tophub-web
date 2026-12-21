export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
  message?: string;
}

export interface GiftCodeItem {
  code: string;
  status: "ACTIVE" | "EXPIRED" | "VALID" | "PENDING_VALIDATION" | "INVALID";
  discovered_at: string;
  expires_at: string | null;
  valid_from?: string | null;
  valid_to?: string | null;
}

export interface PublicGiftcodesResponse {
  items: GiftCodeItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface UserProfileResponse {
  id: string;
  discord_id: string;
  active_plan: "FREE" | "PRO";
  subscription: {
    status: string;
    ends_at: string;
    source: string;
  } | null;
  trial_used: boolean;
}

export interface GameAccountItem {
  id: string;
  uid: string;
  server_id: string;
  nickname: string;
  auto_redeem: boolean;
  auto_checkin: boolean;
  created_at: string;
}

export interface PlanPriceItem {
  id: string;
  months: number;
  amount: number;
  active: boolean;
}

export interface PlanItem {
  id: string;
  code: "FREE" | "PRO";
  name: string;
  description: string | null;
  features: Array<{ id: string; key: string; value: string }>;
  prices: PlanPriceItem[];
}

export interface CheckoutResponse {
  orderCode: number;
  amount: number;
  planName: string;
  months: number;
}

export interface SlotQuotaSummary {
  enforced: boolean;
  slots_used: number;
  max_slots: number;
  grandfathered_count: number;
  is_limit_reached: boolean;
  ip_enrolls_7d: number;
  max_ip_enrolls_7d: number;
  cooldown_active: boolean;
  cooldown_ends_at: string | null;
  swap_cooldown_days: number;
}

export interface PlayerReleaseSlotResponse {
  uid: string;
  slot_active: boolean;
  auto_redeem: boolean;
  auto_checkin: boolean;
  slot_released_at: string;
  cooldown_ends_at: string;
  swap_cooldown_days: number;
}

export interface PlayerPreviewResponse {
  uid: string;
  nickname: string;
  server_id: string;
  is_enrolled?: boolean;
  slot_quota?: SlotQuotaSummary;
}

export interface PlayerHeartbeatResponse {
  uid: string;
  activity_status: "ACTIVE" | "DORMANT";
  active_plan: "FREE" | "PRO" | string;
  keepalive_exempt?: boolean;
  keepalive_exempt_reason?: "PRO" | "VIP_TIER" | "ACTIVE_PAYER_30D" | null;
  last_web_active_at: string;
  keepalive_expires_at: string;
  dormant_at: string | null;
  bot_keepalive_days: number;
  bot_keepalive_enforced: boolean;
  recharged: boolean;
  throttled: boolean;
  woken_up: boolean;
  lazy_redeem_queued: number;
  checkin_queued: boolean;
}

export interface PlayerEnrollResponse {
  uid: string;
  nickname: string;
  server_id: string;
  is_enrolled: boolean;
  auto_redeem: boolean;
  auto_checkin: boolean;
  slot_active?: boolean;
  slot_quota?: SlotQuotaSummary;
  activity_status?: "ACTIVE" | "DORMANT";
  last_web_active_at?: string | null;
  keepalive_expires_at?: string | null;
  keep_alive?: PlayerHeartbeatResponse;
  message?: string;
}

export interface PlayerRunNowResponse {
  uid: string;
  checkin_status: string;
  newly_redeemed: number;
  message: string;
}

export interface PlayerSettingsResponse {
  uid: string;
  auto_redeem: boolean;
  auto_checkin: boolean;
  slot_active?: boolean;
}

export interface PlayerStatusResponse {
  uid: string;
  nickname: string;
  server_id: string;
  active_plan: "FREE" | "PRO";
  ends_at: string | null;
  auto_redeem: boolean;
  auto_checkin: boolean;
  slot_active?: boolean;
  slot_released_at?: string | null;
  token_status: string;
  activity_status?: "ACTIVE" | "DORMANT";
  keepalive_exempt?: boolean;
  keepalive_exempt_reason?: "PRO" | "VIP_TIER" | "ACTIVE_PAYER_30D" | null;
  last_web_active_at?: string | null;
  keepalive_expires_at?: string | null;
  dormant_at?: string | null;
  bot_keepalive_days?: number;
  bot_keepalive_enforced?: boolean;
  recent_redemptions: Array<{
    code: string;
    status: "SUCCESS" | "ALREADY_REDEEMED" | "EXPIRED" | "INELIGIBLE" | "FAILED" | string;
    redeemed_at: string;
  }>;
  checkin_history?: PlayerCheckinHistory;
}

export interface AdminLoginResponse {
  token: string;
  expires_at: string;
}

export interface AdminAccountItem {
  id: string;
  uid: string;
  nickname: string;
  server_id: string;
  country?: string;
  active_plan: string;
  active_plan_source?: SubscriptionSourceType | string | null;
  ends_at: string | null;
  auto_redeem: boolean;
  auto_checkin: boolean;
  token_status: string;
  activity_status?: "ACTIVE" | "DORMANT";
  keepalive_exempt?: boolean;
  keepalive_exempt_reason?: "PRO" | "VIP_TIER" | "ACTIVE_PAYER_30D" | null;
  last_web_active_at?: string | null;
  keepalive_expires_at?: string | null;
  dormant_at?: string | null;
  total_spent_vnd_est?: number;
  funtap_spent_vnd?: number;
  store_spent_pts?: number;
  store_spent_vnd_est?: number;
  spent_last_30d_vnd_est?: number;
  total_payment_orders?: number;
  spender_tier?: SpenderTier;
  last_payment_at?: string | null;
  payments_synced_at?: string | null;
  created_at: string;
}

export interface AdminGiftCodeItem {
  id: string;
  code: string;
  status: "VALID" | "EXPIRED" | "PENDING_VALIDATION";
  source: string;
  valid_from?: string | null;
  valid_to: string | null;
  discovered_at: string;
  redeemed_count: number;
  total_accounts: number;
  active_eligible_count?: number;
  rewards?: string;
  is_public: boolean;
}

export interface AdminVerifyGiftcodeResponse {
  id: string;
  code: string;
  status: "VALID" | "EXPIRED" | "PENDING_VALIDATION";
  game_status: "VALID" | "EXPIRED" | "NOT_FOUND" | "RATE_LIMITED" | "UNKNOWN";
  upstream_message: string;
  message: string;
}

export interface AdminGiftcodeReceiverItem {
  id: string;
  account_id?: string;
  uid: string;
  nickname: string;
  server_id: string;
  status: "SUCCESS" | "PENDING" | "FAILED";
  redeemed_at: string;
}

export interface AdminRedemptionItem {
  id: string;
  game_account_id: string;
  uid: string;
  nickname: string;
  server_id: string;
  gift_code: string;
  status: "SUCCESS" | "ALREADY_REDEEMED" | "EXPIRED" | "INELIGIBLE" | "FAILED";
  api_message: string;
  created_at: string;
}

export interface AdminCheckinItem {
  id: string;
  game_account_id: string;
  uid: string;
  nickname: string;
  server_id: string;
  game_day: string;
  status: "SUCCESS" | "ALREADY_CHECKED" | "INELIGIBLE" | "FAILED" | "PENDING";
  api_message?: string;
  created_at: string;
}

export interface AdminRetryResponse {
  retried_count: number;
  message: string;
}

export interface AdminWeeklyTimelineItem {
  day_of_week: number;
  game_day: string;
  label: string;
  success_count: number;
  total_eligible: number;
  is_today: boolean;
  is_future: boolean;
}

export type CheckinReasonCode =
  | "BOT_SUCCESS"
  | "SELF_CHECKED"
  | "UPSTREAM_FAILED"
  | "ACCOUNT_INELIGIBLE"
  | "QUEUED"
  | "UPCOMING"
  | "NOT_ENROLLED_YET"
  | "SLOT_RELEASED"
  | "DORMANT"
  | "AUTO_CHECKIN_OFF"
  | "TOKEN_ERROR"
  | "MISSED_NO_LOG";

export interface AdminAccountCheckinDay {
  game_day: string;
  day_of_week: number;
  label: string;
  status: "SUCCESS" | "ALREADY_CHECKED" | "FAILED" | "UNCHECKED" | "UPCOMING" | string;
  api_message?: string | null;
  reason_code?: CheckinReasonCode;
  is_today: boolean;
  is_future: boolean;
  checked_at: string | null;
}

export interface AdminAccountCheckinHistory {
  account: {
    id: string;
    uid: string;
    nickname: string;
    server_id: string;
  };
  stats: {
    total_days: number;
    checked_days: number;
    streak: number;
  };
  weeks: {
    current_week: AdminAccountCheckinDay[];
    previous_week: AdminAccountCheckinDay[];
  };
}

export type PlayerCheckinHistory = AdminAccountCheckinHistory;

export interface AdminAccountTodayCheckinResult {
  id: string;
  game_day: string;
  status: string;
  api_message: string;
  already_completed: boolean;
}

export type CommentIntentTag = "DISCUSSION" | "QUESTION" | "TIP";
export type CommentStatus = "APPROVED" | "PENDING_REVIEW" | "HIDDEN" | "DELETED";

export interface PublicCommentItem {
  id: string;
  page_key: string;
  author_nickname: string;
  author_server_id: string;
  is_admin_author: boolean;
  is_pro_author: boolean;
  parent_id: string | null;
  reply_to_comment_id: string | null;
  reply_to_nickname: string | null;
  reply_to_server_id: string | null;
  intent_tag: CommentIntentTag;
  content: string;
  status: "APPROVED" | "PENDING_REVIEW";
  is_pinned: boolean;
  helpful_count: number;
  viewer_has_liked: boolean;
  is_own_comment: boolean;
  created_at: string;
  replies?: PublicCommentItem[];
}

export interface PublicCommentsListResponse {
  items: PublicCommentItem[];
  total: number;
  page: number;
  limit: number;
}

export interface AdminCommentItem {
  id: string;
  page_key: string;
  author_uid: string | null;
  author_nickname: string;
  author_server_id: string;
  is_admin_author: boolean;
  is_pro_author: boolean;
  parent_id: string | null;
  reply_to_comment_id: string | null;
  reply_to_nickname: string | null;
  reply_to_server_id: string | null;
  intent_tag: CommentIntentTag;
  content: string;
  status: CommentStatus;
  flagged_reason: string | null;
  is_pinned: boolean;
  helpful_count: number;
  created_at: string;
}

export interface PaginatedAdminResponse<T, TSummary = undefined> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  summary?: TSummary;
}

export interface SystemHealthStatus {
  status: "ok" | "error";
  db: boolean;
  bot: boolean;
  uptime?: number;
  timestamp?: string;
}

export interface AdminAccountsSummary {
  total_accounts: number;
  pro_count: number;
  active_bots_count: number;
  servers: string[];
  countries?: string[];
  active_keepalive_count?: number;
  dormant_count?: number;
  exempt_count?: number;
  valid_token_count?: number;
  bot_keepalive_enforced?: boolean;
}

export interface AdminGiftcodesSummary {
  total_codes: number;
  active_codes_count: number;
}

export interface AdminRedemptionsSummary {
  total_redemptions: number;
  success_count?: number;
  already_redeemed_count?: number;
  expired_count?: number;
  ineligible_count?: number;
  failed_count: number;
  distinct_codes: string[];
}

export interface AdminCheckinsSummary {
  total_checkins: number;
  failed_count: number;
  ineligible_count?: number;
  pending_count: number;
  already_checked_count: number;
  success_count: number;
  distinct_days: string[];
}

export type AdminAccountsListResponse = PaginatedAdminResponse<AdminAccountItem, AdminAccountsSummary>;
export type AdminGiftcodesListResponse = PaginatedAdminResponse<AdminGiftCodeItem, AdminGiftcodesSummary>;
export type AdminGiftcodeReceiversListResponse = PaginatedAdminResponse<AdminGiftcodeReceiverItem>;
export type AdminRedemptionsListResponse = PaginatedAdminResponse<AdminRedemptionItem, AdminRedemptionsSummary>;
export type AdminCheckinsListResponse = PaginatedAdminResponse<AdminCheckinItem, AdminCheckinsSummary>;

export interface AdminCommentsListResponse {
  items: AdminCommentItem[];
  total: number;
  page: number;
  limit: number;
  total_pages?: number;
  summary: {
    pending_count: number;
    approved_count: number;
    hidden_count: number;
  };
}

export interface AdminBannedWordsResponse {
  default_words: string[];
  custom_words: string[];
}


export type SpenderTier = "MEGA_WHALE" | "WHALE" | "DOLPHIN" | "PAYER" | "F2P";
export type PaymentChannel = "FUNTAP" | "OFFICIAL_STORE";
export type SpenderActivityStatus = "ACTIVE_SPENDER" | "DORMANT_WHALE" | "NORMAL" | "NONE";

export interface AdminPaymentOrderItem {
  id: string;
  txn_no: string;
  order_no: string;
  description: string;
  amount: number;
  currency: string;
  method: string;
  acquirer: string;
  status: number | string;
  is_success: boolean;
  created_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  channel?: PaymentChannel;
  order_id?: string;
  package_name?: string;
  package_code?: string | null;
  quantity?: number;
  raw_amount?: number;
  raw_currency?: string;
  amount_vnd?: number;
  amount_vnd_est?: number;
  payment_method?: string;
  paid_at?: string;
}

export interface AdminPaymentMethodStat {
  method: string;
  count: number;
  amount_vnd: number;
}

export interface AdminAccountPaymentsSummary {
  uid?: string;
  country?: string;
  total_orders: number;
  fetched_orders?: number;
  success_orders: number;
  total_amount_vnd: number;
  average_amount_vnd: number;
  max_order_amount_vnd: number;
  max_order_description: string | null;
  first_payment_at: string | null;
  last_payment_at: string | null;
  funtap_amount_vnd?: number;
  store_amount_pts?: number;
  store_amount_vnd_est?: number;
  funtap_orders_count?: number;
  store_orders_count?: number;
  spender_tier: SpenderTier;
  is_partial_history: boolean;
  methods_breakdown: AdminPaymentMethodStat[];
}

export interface AdminAccountPaymentsResponse {
  account: {
    id: string;
    uid: string;
    nickname: string;
    server_id: string;
    country?: string;
  };
  items: AdminPaymentOrderItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  summary: AdminAccountPaymentsSummary;
  fetched_at: string;
  sync_warning?: string;
}

export interface AdminWhaleLeaderboardItem {
  id: string;
  uid: string;
  nickname: string | null;
  server_id: string;
  country: string;
  active_plan: "PRO" | "FREE" | string;
  token_status: string;
  spender_tier: SpenderTier;
  activity_status: SpenderActivityStatus;
  total_spent_vnd_est: number;
  funtap_spent_vnd: number;
  store_spent_pts: number;
  store_spent_vnd_est: number;
  spent_last_30d_vnd_est: number;
  total_payment_orders: number;
  first_payment_at?: string | null;
  last_payment_at: string | null;
  payments_synced_at: string | null;
}

export interface AdminCountryBreakdownItem {
  country: string;
  accounts?: number;
  payers?: number;
  revenue_vnd_est?: number;
  accounts_count?: number;
  paying_count?: number;
  total_spent_vnd_est?: number;
  funtap_spent_vnd?: number;
  store_spent_pts?: number;
}

export interface AdminServerBreakdownItem {
  server_id: string;
  accounts?: number;
  payers?: number;
  whales?: number;
  revenue_vnd_est?: number;
  accounts_count?: number;
  paying_count?: number;
  total_spent_vnd_est?: number;
}

export interface AdminPaymentSyncJobState {
  status?: "IDLE" | "RUNNING" | "COMPLETED" | "FAILED";
  isRunning?: boolean;
  startedAt: string | null;
  finishedAt: string | null;
  totalAccounts: number;
  processedAccounts: number;
  succeededAccounts?: number;
  successCount?: number;
  failedAccounts?: number;
  failedCount?: number;
  currentAccountNickname?: string | null;
  lastError?: string | null;
  lastTriggerSource?: "CRON" | "MANUAL" | "STARTUP" | null;
}

export interface AdminWhaleAnalyticsKpis {
  total_accounts: number;
  paying_accounts_count: number;
  f2p_count: number;
  conversion_rate_pct: number;
  total_spent_vnd_est: number;
  funtap_spent_vnd: number;
  store_spent_pts: number;
  store_spent_vnd_est: number;
  spent_last_30d_vnd_est: number;
  mega_whale_count: number;
  whale_count: number;
  dolphin_count: number;
  payer_count: number;
  active_spenders_count: number;
  dormant_whales_count: number;
  point_to_vnd_rate: number;
}

export interface AdminSpenderTierThresholds {
  mega_whale_vnd: number;
  whale_vnd: number;
  dolphin_vnd: number;
  payer_min_vnd: number;
}

export interface AdminWhaleAnalyticsSummary {
  total_accounts: number;
  paying_accounts_count: number;
  paying_ratio_percent: number;
  total_revenue_vnd_est: number;
  funtap_revenue_vnd: number;
  store_revenue_pts: number;
  store_revenue_vnd_est: number;
  store_point_to_vnd_rate: number;
  tier_thresholds?: AdminSpenderTierThresholds;
  tier_counts: Record<SpenderTier, number>;
  active_spenders_count: number;
  dormant_whales_count: number;
  countries_breakdown: AdminCountryBreakdownItem[];
  top_servers_breakdown: AdminServerBreakdownItem[];
  sync_job: AdminPaymentSyncJobState;
}

export interface AdminWhaleAnalyticsResponse {
  items: AdminWhaleLeaderboardItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  summary?: AdminWhaleAnalyticsSummary;
  kpis?: AdminWhaleAnalyticsKpis;
  by_server?: AdminServerBreakdownItem[];
  by_country?: AdminCountryBreakdownItem[];
  countries: string[];
  servers: string[];
}

export interface AdminSystemParamItem {
  id: string;
  group: string;
  code: string;
  value: string;
  description: string | null;
  status: "ACTIVE" | "INACTIVE";
  created_at: string;
  updated_at: string;
}

export interface AdminSystemParamsListResponse {
  items: AdminSystemParamItem[];
  groups: string[];
}

export type AdminProxyRuntimeStatus =
  | "DISABLED"
  | "EXPIRED"
  | "COOLDOWN"
  | "HEALTHY"
  | "BLOCKED"
  | "ERROR"
  | "UNKNOWN";

export interface AdminProxyItem {
  id: string;
  label: string | null;
  protocol: string;
  host: string;
  port: number;
  username: string | null;
  has_password: boolean;
  enabled: boolean;
  expires_at?: string | null;
  last_status: string;
  last_error: string | null;
  last_exit_ip: string | null;
  last_latency_ms: number | null;
  last_checked_at: string | null;
  runtime_status: AdminProxyRuntimeStatus;
  cooldown_until: string | null;
  success_count: number;
  failure_count: number;
  created_at: string;
}

export interface AdminProxySettings {
  allow_direct_fallback: boolean;
  min_interval_ms: number;
}

export interface AdminProxiesListResponse {
  items: AdminProxyItem[];
  settings: AdminProxySettings;
  pool: {
    total: number;
    healthy: number;
    cooling: number;
    disabled: number;
    expired?: number;
  };
}

export interface AdminProxyCreateResult {
  created: AdminProxyItem[];
  skipped: Array<{ line: number; raw: string; reason: string }>;
}

export interface AdminProxyTestResult {
  result: {
    status: "HEALTHY" | "BLOCKED" | "ERROR";
    exitIp: string | null;
    latencyMs: number | null;
    upstreamStatus: number | null;
    error: string | null;
  };
  proxy: AdminProxyItem;
}

export interface AdminRecoveryReplayResult {
  dry_run: boolean;
  accounts: { restorable: number; restored: number; uids: string[] };
  redemptions: {
    matched: number;
    enqueued: number;
    by_code: Record<string, number>;
  };
  checkins: { game_day: string; failed: number; triggered: boolean };
}

export type AdminAnnouncementType =
  | "CALCULATOR"
  | "FEATURE"
  | "GUIDE"
  | "GIFTCODE"
  | "EVENT"
  | "MAINTENANCE";

export interface AdminAnnouncementLocaleText {
  vi: string;
  en: string;
}

export interface AdminAnnouncementItem {
  id: string;
  type: AdminAnnouncementType;
  isActive: boolean;
  href: string;
  startsAt?: string | null;
  endsAt?: string | null;
  badge: AdminAnnouncementLocaleText;
  message: AdminAnnouncementLocaleText;
  ctaLabel: AdminAnnouncementLocaleText;
  sortOrder?: number;
  updatedAt?: string;
}

export interface PublicAnnouncementsListResponse {
  items: AdminAnnouncementItem[];
  total: number;
}

export interface AdminAnnouncementsListResponse {
  items: AdminAnnouncementItem[];
  summary: {
    total: number;
    active: number;
  };
}

export interface AdminCreateAnnouncementInput {
  type: AdminAnnouncementType;
  isActive?: boolean;
  href: string;
  startsAt?: string | null;
  endsAt?: string | null;
  badge: AdminAnnouncementLocaleText;
  message: AdminAnnouncementLocaleText;
  ctaLabel: AdminAnnouncementLocaleText;
}

export type AdminUpdateAnnouncementInput = Partial<AdminCreateAnnouncementInput> & {
  sortOrder?: number;
};

export type SubscriptionSourceType = "ADMIN_GRANT" | "PAYMENT" | "TRIAL";

export interface AdminSubscriptionItem {
  id: string;
  game_account_id: string;
  uid: string;
  nickname: string;
  server_id: string;
  country?: string;
  token_status: string;
  activity_status?: "ACTIVE" | "DORMANT" | string;
  auto_redeem: boolean;
  auto_checkin: boolean;
  slot_active?: boolean;
  plan_code: string;
  status: string;
  source: SubscriptionSourceType | string;
  starts_at: string;
  ends_at: string;
  note: string | null;
  granted_by: string | null;
  is_currently_active: boolean;
  created_at: string;
}

export interface AdminSubscriptionsSummary {
  active_total: number;
  admin_granted_active: number;
  paid_active: number;
  expiring_soon_7d: number;
}

export interface AdminSubscriptionsListResponse {
  items: AdminSubscriptionItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
  summary: AdminSubscriptionsSummary;
}

export interface AdminAccountSubscriptionsResponse {
  account: {
    id: string;
    uid: string;
    nickname: string;
    server_id: string;
    token_status: string;
    activity_status: string;
    slot_active: boolean;
    auto_redeem: boolean;
    auto_checkin: boolean;
  };
  active_plan: "PRO" | "FREE";
  active_ends_at: string | null;
  has_active_payment: boolean;
  has_active_admin_grant: boolean;
  items: Array<{
    id: string;
    plan_code: string;
    status: string;
    source: SubscriptionSourceType | string;
    starts_at: string;
    ends_at: string;
    note: string | null;
    granted_by: string | null;
    is_currently_active: boolean;
    created_at: string;
  }>;
}

export interface AdminGrantProInput {
  uids: string[];
  days?: number;
  ends_at?: string;
  note?: string | null;
  activate_bot?: boolean;
  enable_auto_redeem?: boolean;
  enable_auto_checkin?: boolean;
}

export interface AdminGrantProSuccessItem {
  accountId: string;
  uid: string;
  nickname: string;
  subscriptionId: string;
  startsAt: string;
  endsAt: string;
  tokenStatus: string;
}

export interface AdminGrantProBulkResponse {
  succeeded: AdminGrantProSuccessItem[];
  failed: Array<{ uid: string; code: string; message: string }>;
}

export interface AdminRevokeProInput {
  scope: "ADMIN_GRANT_ONLY" | "ALL";
  reason?: string | null;
}

export interface AdminRevokeProResponse {
  accountId: string;
  uid: string;
  revokedCount: number;
  remainingPlan: "PRO" | "FREE";
  remainingEndsAt: string | null;
}

// ============================================================================
// Dynamic Guides CMS & Forum-Hub Contracts
// ============================================================================

export type GuideSortOption = "latest" | "views" | "likes" | "interactions";
export type GuideBadgeOption = "FREE" | "PRO" | "HOT";
export type GuidePostStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "PENDING_REVIEW"
  | "REJECTED"
  | "ARCHIVED";

export interface PublicGuidePostSummary {
  id: string;
  slug: string;
  topic_slug: string;
  title_vi: string | null;
  title_en: string | null;
  summary_vi: string | null;
  summary_en: string | null;
  badge: GuideBadgeOption | string;
  is_pinned: boolean;
  reading_minutes: number;
  author_name: string;
  author_type: string;
  view_count: number;
  like_count: number;
  comment_count: number;
  interaction_score: number;
  available_locales: Array<"vi" | "en">;
  published_at: string;
}

export interface PublicGuideTopicItem {
  id: string;
  slug: string;
  icon_name: string;
  sort_order: number;
  name_vi: string;
  name_en: string;
  desc_vi: string;
  desc_en: string;
  total_posts: number;
  posts: PublicGuidePostSummary[];
}

export interface PublicGuidePostDetail extends PublicGuidePostSummary {
  content_md_vi: string | null;
  content_md_en: string | null;
  viewer_has_liked: boolean;
  updated_at: string;
}

export interface PublicGuideTopicsResponse {
  topics: PublicGuideTopicItem[];
}

export interface PublicGuideTopicPostsResponse {
  topic: Omit<PublicGuideTopicItem, "posts">;
  featured_posts: PublicGuidePostSummary[];
  items: PublicGuidePostSummary[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface PublicGuidePostDetailResponse {
  topic: Omit<PublicGuideTopicItem, "posts" | "total_posts">;
  post: PublicGuidePostDetail;
  adjacent: {
    prev: PublicGuidePostSummary | null;
    next: PublicGuidePostSummary | null;
  };
}

export interface GuidesSitemapResponse {
  topics: Array<{ slug: string; updated_at: string }>;
  posts: Array<{ topic_slug: string; slug: string; updated_at: string }>;
}

export interface AdminGuideTopicItem {
  id: string;
  slug: string;
  icon_name: string;
  sort_order: number;
  name_vi: string;
  name_en: string;
  desc_vi: string;
  desc_en: string;
  is_active: boolean;
  post_count: number;
  created_at: string;
  updated_at: string;
}

export interface AdminGuidePostItem {
  id: string;
  topic_id: string;
  topic_slug: string;
  topic_name_vi: string;
  topic_name_en: string;
  slug: string;
  author_type: string;
  author_name: string;
  title_vi: string | null;
  title_en: string | null;
  summary_vi: string | null;
  summary_en: string | null;
  content_md_vi?: string | null;
  content_md_en?: string | null;
  badge: GuideBadgeOption | string;
  status: GuidePostStatus | string;
  is_pinned: boolean;
  reading_minutes: number;
  view_count: number;
  like_count: number;
  comment_count: number;
  interaction_score: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminGuidePostsListResponse {
  items: AdminGuidePostItem[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface AdminCreateGuideTopicInput {
  slug: string;
  icon_name: string;
  sort_order?: number;
  name_vi: string;
  name_en: string;
  desc_vi: string;
  desc_en: string;
  is_active?: boolean;
}

export interface AdminUpdateGuideTopicInput {
  icon_name?: string;
  sort_order?: number;
  name_vi?: string;
  name_en?: string;
  desc_vi?: string;
  desc_en?: string;
  is_active?: boolean;
}

export interface AdminCreateGuidePostInput {
  topic_id: string;
  slug?: string;
  author_name?: string;
  title_vi?: string | null;
  title_en?: string | null;
  summary_vi?: string | null;
  summary_en?: string | null;
  content_md_vi?: string | null;
  content_md_en?: string | null;
  badge?: GuideBadgeOption;
  status?: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  is_pinned?: boolean;
  reading_minutes?: number;
}

export type AdminUpdateGuidePostInput = Partial<AdminCreateGuidePostInput>;
