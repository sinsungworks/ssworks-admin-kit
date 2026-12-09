// @ssworks/admin-ui — Vue 3 + Vuetify 4 관리자 공통 UI.
//
// 🔴 소비 프로젝트는 CSS 를 직접 들여온다:
//    import '@ssworks/admin-ui/style.css'
//    (vuetify/styles · @mdi/font 는 프로젝트의 plugins/vuetify.ts 가 import 한다)

// ── 레이아웃 프리미티브 ─────────────────────────────────────────────────
export { default as CardLayout } from './components/ui/CardLayout.vue'
export { default as PanelLayout } from './components/ui/PanelLayout.vue'
export { default as ColumnLayout } from './components/ui/ColumnLayout.vue'
export { default as ColumnPane } from './components/ui/ColumnPane.vue'
export { default as CompactBackBar } from './components/ui/CompactBackBar.vue'
export { useCompact, type CompactBreakpoint } from './composables/useCompact.js'
export {
  useCompactPane,
  type CompactPaneOptions,
  type CompactPaneController,
} from './composables/useCompactPane.js'

// ── 공용 다이얼로그 · 필드 ─────────────────────────────────────────────
export { default as BaseDialog } from './components/common/BaseDialog.vue'
export { default as ConfirmDialog } from './components/common/ConfirmDialog.vue'
export { default as ReauthDialog } from './components/common/ReauthDialog.vue'
export { default as EmptyState } from './components/common/EmptyState.vue'
export { default as PasswordField } from './components/common/PasswordField.vue'

// ── 서버 페이지네이션 표 ───────────────────────────────────────────────
export { default as DataTablePanel } from './components/table/DataTablePanel.vue'
export { default as DataTableBody } from './components/table/DataTableBody.vue'
export {
  ADMIN_LIST_MAX_PAGE_SIZE,
  DEFAULT_ITEMS_PER_PAGE_OPTIONS,
  formatSortLabel,
  type AdminTableHeader,
  type AdminTableSort,
} from './components/table/data-table.js'

// ── 토스트 ────────────────────────────────────────────────────────────
export { default as AdminToast } from './toast/AdminToast.vue'
export {
  createToast,
  useToast,
  TOAST_KEY,
  DEFAULT_TOAST_TIMEOUT_MS,
  type ToastApi,
  type ToastColor,
  type ToastPlugin,
  type ToastState,
  type CreateToastOptions,
} from './toast/toast.js'

// ── 확인 창(이탈 확인 등) ─────────────────────────────────────────────
export { default as AdminConfirm } from './confirm/AdminConfirm.vue'
export {
  createConfirm,
  useConfirm,
  CONFIRM_KEY,
  type ConfirmApi,
  type ConfirmPlugin,
  type ConfirmRequest,
  type ConfirmState,
} from './confirm/confirm.js'

// ── Vuetify 프리셋 ────────────────────────────────────────────────────
export {
  createAdminVuetify,
  buildAdminVuetifyOptions,
  ADMIN_VUETIFY_DEFAULTS,
  ADMIN_VUETIFY_GLOBAL_DEFAULTS,
  ADMIN_VUETIFY_FIELD_DEFAULTS,
  ADMIN_VUETIFY_BUTTON_DEFAULTS,
  type AdminVuetifyOptions,
} from './vuetify/createAdminVuetify.js'

// ── 권한 ──────────────────────────────────────────────────────────────
export { createUsePermission } from './permission/createUsePermission.js'
export type { PermissionCheck } from '@ssworks/admin-shared'

// ── 역할 · 설정 ───────────────────────────────────────────────────────
export { default as PermissionMatrix } from './components/permission/PermissionMatrix.vue'
export {
  assertMatrixCoversPermissions,
  type PermissionMatrixCategory,
  type PermissionMatrixColumn,
  type PermissionMatrixRow,
} from './components/permission/permission-matrix.js'
export {
  useRoleEditor,
  type RoleEditor,
  type RoleEditorApi,
  type RoleEditorOptions,
  type RoleEditorAction,
  type RoleDialogText,
  type RoleForm,
  type RoleWriteContext,
  type PermissionMatrixBindings,
} from './composables/useRoleEditor.js'
export { default as SettingsShell } from './layout/SettingsShell.vue'

// ── 컨텍스트 (셸 → 호스트 앱) ────────────────────────────────────────
export {
  createAdminUi,
  useAdminUi,
  ADMIN_UI_KEY,
  type AdminUserInfo,
  type AdminUiOptions,
  type AdminUiContext,
  type AdminUiPlugin,
} from './context/admin-ui.js'

// ── 메뉴 ──────────────────────────────────────────────────────────────
export { default as MainMenu } from './menu/MainMenu.vue'
export { default as MainMenuItem } from './menu/MainMenuItem.vue'
export {
  filterMenu,
  buildMenu,
  flattenRoutes,
  assertParentAnyPermissionsCoverChildren,
  type MenuNode,
} from './menu/menu.js'

// ── 레이아웃 셸 ───────────────────────────────────────────────────────
export { default as AppBar, type AppBarMenuItem } from './layout/AppBar.vue'
export {
  default as AdminShell,
  type AdminShellMenuProps,
  type AdminShellAppBarProps,
} from './layout/AdminShell.vue'
export { default as AuthShell } from './layout/AuthShell.vue'
export { default as IpBlockedDialog } from './components/common/IpBlockedDialog.vue'

// ── 라우터 ────────────────────────────────────────────────────────────
export { defineAdminRoute, type AdminRouteMeta } from './router/route-meta.js'
export { createAdminGuard, type AdminGuardDeps } from './router/guard.js'
export { createTitleGuard } from './router/title-guard.js'
export { installChunkRecovery } from './router/recovery.js'
export { safeRedirect } from './router/safe-redirect.js'

// ── API 클라이언트 ────────────────────────────────────────────────────
export { createApiClient, type ApiClientOptions, type ApiClient } from './api/client.js'
export { ApiError } from './api/error.js'
export {
  DEFAULT_UPLOAD_ERROR_MESSAGES,
  uploadErrorMessage,
  type UploadErrorMessages,
} from './api/upload-errors.js'
export { toFieldErrors } from './api/field-errors.js'

// ── 세션 스토어 ───────────────────────────────────────────────────────
export {
  createAppStore,
  SessionNotEstablishedError,
  type AppStoreOptions,
  type AppStoreState,
  type AppStoreActions,
} from './store/app-store.js'

// ── composable ────────────────────────────────────────────────────────
export { useDirtyGuard, type DirtyGuardOptions } from './composables/useDirtyGuard.js'
export { useTableSelection } from './composables/useTableSelection.js'
export { useQuerySyncedFilter, type QuerySyncOptions } from './composables/useQuerySyncedFilter.js'
export {
  queryCodec,
  withDefault,
  bindQueryCodecs,
  type QueryCodec,
  type DefaultedQueryCodec,
  type QueryCodecSpec,
  type QuerySyncBinding,
  type RawQueryValue,
} from './composables/query-codec.js'
export {
  useServerTable,
  type ServerTable,
  type ServerTableOptions,
  type ServerTableParams,
} from './composables/useServerTable.js'
export {
  useWriteFlow,
  type WriteFlow,
  type WriteRunOptions,
  type ConfirmDialogBindings,
  type ReauthDialogBindings,
} from './composables/useWriteFlow.js'

// ── 세션 · 비밀번호 ───────────────────────────────────────────────────
export { copyText, type CopyResult } from './utils/copy-text.js'
export { default as SessionTable } from './components/session/SessionTable.vue'
export {
  DEFAULT_SESSION_TABLE_MESSAGES,
  type SessionTableRow,
  type SessionTableMessages,
  type SessionLabelView,
} from './components/session/session-table.js'
export {
  useSessions,
  type Sessions,
  type UseSessionsOptions,
  type SessionTableBindings,
  type SessionMessages,
  type SessionDialogText,
  type SessionAction,
  type SessionRevokedEvent,
} from './composables/useSessions.js'
export { default as TemporaryPasswordDialog } from './components/password/TemporaryPasswordDialog.vue'
export { default as PasswordChangeForm } from './components/password/PasswordChangeForm.vue'

// ── 조직 ──────────────────────────────────────────────────────────────
export { default as TeamTree } from './components/team/TeamTree.vue'
export { default as TeamMoveDialog } from './components/team/TeamMoveDialog.vue'
export {
  DEFAULT_TEAM_MOVE_DIALOG_MESSAGES,
  type TeamMoveDialogMessages,
} from './components/team/team-move-dialog.js'
export {
  DEFAULT_TEAM_TREE_MESSAGES,
  type TeamAction,
  type TeamEdit,
  type TeamEditTarget,
  type TeamCommitSource,
  type TeamMoveSource,
  type TeamTreeMessages,
} from './components/team/team-tree.js'
export {
  useTeamTree,
  DEFAULT_TEAM_MESSAGES,
  type UseTeamTreeOptions,
  type TeamTreeController,
  type TeamTreeBindings,
  type TeamMoveDialogBindings,
  type TeamMessages,
  type TeamDialogText,
  type TeamDoneEvent,
  type TeamDoneAction,
} from './composables/useTeamTree.js'
export { default as TeamUserList } from './components/team/TeamUserList.vue'
export {
  DEFAULT_TEAM_USER_LIST_MESSAGES,
  type TeamUserRow,
  type TeamUserQuery,
  type TeamUserPage,
  type TeamUserListMessages,
} from './components/team/team-user-list.js'

// ── 마크다운 · 약관 ───────────────────────────────────────────────────
export { default as MarkdownView } from './components/markdown/MarkdownView.vue'
export { default as MarkdownEditor } from './components/markdown/MarkdownEditor.vue'
export {
  DEFAULT_MARKDOWN_EDITOR_MESSAGES,
  type MarkdownEditorMode,
  type MarkdownEditorMessages,
} from './components/markdown/markdown-editor.js'
export {
  useImageAttachments,
  type UseImageAttachmentsOptions,
  type ImageAttachments,
  type ImageAttachmentProgress,
} from './composables/useImageAttachments.js'
export {
  DEFAULT_IMAGE_ATTACHMENT_MESSAGES,
  type ImageAttachmentMessages,
  type ImageAttachmentRejection,
  type ImageAttachmentRejectReason,
} from './composables/image-attachments.js'
export { default as LegalDocumentEditor } from './components/legal/LegalDocumentEditor.vue'
export {
  DEFAULT_LEGAL_MESSAGES,
  DEFAULT_LEGAL_DOCUMENT_EDITOR_MESSAGES,
  type LegalKindOption,
  type LegalPublishBlock,
  type LegalDialogText,
  type LegalMessages,
  type LegalDocumentEditorMessages,
} from './components/legal/legal-document.js'
export {
  useLegalDocuments,
  type UseLegalDocumentsOptions,
  type LegalDocumentsController,
  type LegalDocumentEditorBindings,
  type LegalDetailDialogBindings,
  type LegalDoneEvent,
} from './composables/useLegalDocuments.js'

// ── 감사 로그 ─────────────────────────────────────────────────────────
export { default as AuditLogViewer } from './components/audit/AuditLogViewer.vue'
export {
  CORE_AUDIT_ACTION_GROUPS,
  DEFAULT_AUDIT_LOG_MESSAGES,
  type AuditActorOption,
  type AuditActionGroup,
  type AuditLogDraft,
  type AuditLogFilter,
  type AuditFilterItem,
  type AuditLogMessages,
} from './components/audit/audit-log.js'
export {
  useAuditLogs,
  type UseAuditLogsOptions,
  type AuditLogs,
  type AuditLogViewerBindings,
} from './composables/useAuditLogs.js'

// ── IP 접근 제어 ──────────────────────────────────────────────────────
export { default as IpAccessManager } from './components/ip-access/IpAccessManager.vue'
export {
  DEFAULT_IP_ACCESS_MESSAGES,
  type IpRuleForm,
  type IpPreviewState,
  type IpPreviewView,
  type IpUserOption,
  type IpExtraTargetView,
  type IpWriteContext,
  type IpSelectItem,
  type IpAccessAlert,
  type IpAccessMessages,
} from './components/ip-access/ip-access.js'
export type {
  IpExtraScopeOption,
  IpTargetOption,
  IpRuleFocus,
  IpRulePrefill,
  IpScopeCatalog,
} from './components/ip-access/ip-scope-choices.js'
export {
  useIpAccessRules,
  type UseIpAccessRulesOptions,
  type IpAccessRules,
  type IpAccessManagerBindings,
  type IpRuleDoneEvent,
} from './composables/useIpAccessRules.js'
