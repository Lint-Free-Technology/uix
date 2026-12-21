import { BrowserID } from "./browser_id";
import { hass } from "./hass";
import { hasTemplate, renderLockConfirmationTemplate } from "./templates";
import { parseDuration } from "./common/parse-duration";

export interface LockEntry {
  active?: boolean;
  pin?: string | number;
  code?: string | number;
  confirmation?: string | boolean | { title?: string; text?: string };
  users?: string[];
  admins?: boolean;
  except?: string[];
  retry_delay?: string | number;
  max_retries?: number;
  max_retries_delay?: string | number;
  retry_action?: Record<string, any>;
  failed_action?: Record<string, any>;
}

export interface LockRetryState { retryCount: number; retryUntil: number }
export const createLockRetryState = (): LockRetryState => ({ retryCount: 0, retryUntil: 0 });

export interface CodeDialogConfig {
  title?: string;
  submit_text?: string;
  cancel_text?: string;
}

export interface LockUser {
  id?: string;
  name?: string;
  is_admin?: boolean;
}

export interface LockAccessConfig {
  locks?: LockEntry[];
  secure_locks?: string | string[];
  /** Reject the former prerelease key rather than silently dropping its lock. */
  backend_locks?: unknown;
  permissive?: boolean;
  code_dialog?: CodeDialogConfig;
}

export interface LockAccessState {
  requiresUnlock: boolean;
  blocked: boolean;
  invalid?: boolean;
  codeFormat?: "number" | "text" | null;
  confirmation?: string | boolean | { title?: string; text?: string };
  retryAfter?: number;
  dynamic?: boolean;
  lock?: LockEntry | null;
}

interface LockActionDataContext {
  user: LockUser;
  retryCount: number;
  browserId: string | null;
}

/**
 * Resolve explicit UIX values in an action's `data`, without treating data as
 * a template. Exact-token matching preserves the type of retry values.
 */
export const withLockActionData = (
  action: Record<string, any>,
  context: LockActionDataContext,
): Record<string, any> => {
  const values: Record<string, unknown> = {
    "$uix.user": context.user.name ?? null,
    "$uix.user.id": context.user.id ?? null,
    "$uix.user.name": context.user.name ?? null,
    "$uix.user.is_admin": context.user.is_admin === true,
    "$uix.retry": context.retryCount,
    "$uix.retry.count": context.retryCount,
    "$uix.browser": context.browserId,
    "$uix.browser_id": context.browserId,
  };
  const substitute = (value: unknown): unknown => {
    if (typeof value === "string" && Object.prototype.hasOwnProperty.call(values, value)) return values[value];
    if (Array.isArray(value)) return value.map(substitute);
    if (value && typeof value === "object") {
      const substituted: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) substituted[key] = substitute(item);
      return substituted;
    }
    return value;
  };

  if (!("data" in action)) return { ...action };
  return { ...action, data: substitute(action.data) };
};

export const createLockActionDataContext = (
  user?: LockUser,
  retryCount = 0,
): LockActionDataContext => ({
  user: user ?? {},
  retryCount,
  browserId: BrowserID() || null,
});

const lockIds = (config: LockAccessConfig): string[] | null => {
  const value = config.secure_locks;
  const ids = typeof value === "string" ? [value] : value;
  if (Array.isArray(ids) && ids.length > 0 && ids.length <= 100 && ids.every((id) => typeof id === "string" && id.length > 0)) return ids;
  return null;
};

/** Ask the backend for the authenticated user's current state; fail closed. */
export const getLockAccessState = async (config: LockAccessConfig, user?: LockUser): Promise<LockAccessState> => {
  if (config.backend_locks !== undefined) return { requiresUnlock: false, blocked: true, invalid: true };
  if (config.locks !== undefined && config.secure_locks !== undefined) return { requiresUnlock: false, blocked: true, invalid: true };
  if (config.locks !== undefined || config.secure_locks === undefined) {
    const locks = config.locks === undefined ? [] : config.locks;
    if (!Array.isArray(locks) || locks.some((entry) => !entry || typeof entry !== "object" || Array.isArray(entry) ||
      ("code" in entry && entry.code === null) || ("pin" in entry && entry.pin === null))) {
      return { requiresUnlock: false, blocked: true, invalid: true };
    }
    let inactive: LockEntry | null = null;
    for (const lock of locks) {
      const named = Array.isArray(lock.users) && lock.users.length > 0;
      const matches = named ? lock.users!.includes(user?.name ?? "") || (user?.is_admin === true && lock.admins === true)
        : !(user?.is_admin && lock.admins !== true) && !(Array.isArray(lock.except) && lock.except.includes(user?.name ?? ""));
      if (matches && lock.active !== false) return { requiresUnlock: true, blocked: false, lock };
      if (matches && !inactive) inactive = lock;
    }
    return { requiresUnlock: false, blocked: !inactive && config.permissive !== true && user?.is_admin !== true, lock: inactive };
  }
  const ids = lockIds(config);
  if (!ids) return { requiresUnlock: false, blocked: true, invalid: true };
  try {
    const hs = await hass();
    const result = await hs.callWS({ type: "uix/lock/status", locks: ids });
    if (result.state === "allowed") return { requiresUnlock: false, blocked: false, dynamic: result.dynamic === true };
    if (result.state === "invalid") return { requiresUnlock: false, blocked: true, invalid: true, dynamic: result.dynamic === true };
    if (result.state !== "challenge") return { requiresUnlock: false, blocked: true, dynamic: result.dynamic === true };
    return { requiresUnlock: true, blocked: false, codeFormat: result.code_format,
      confirmation: result.confirmation, retryAfter: result.retry_after, dynamic: result.dynamic === true };
  } catch {
    return { requiresUnlock: false, blocked: true, invalid: true };
  }
};

/** Show the challenge and ask the backend to verify the submitted code. */
export const requestLockAccess = async ({ config, anchor, user, templateVariables = {}, retryState = createLockRetryState() }: {
  config: LockAccessConfig;
  user?: LockUser;
  anchor: HTMLElement;
  templateVariables?: Record<string, any>;
  retryState?: LockRetryState;
}): Promise<boolean> => {
  const ids = lockIds(config);
  const state = await getLockAccessState(config, user);
  const showInvalid = async () => {
    const helpers: any = await (window as any).loadCardHelpers();
    await helpers.showAlertDialog(anchor, { title: "Lock failed", text: user?.is_admin
      ? "Check the lock configuration and connection to Home Assistant. If a Foundry or Broker lock uses !secret, move it to a secure lock."
      : "Contact your administrator." });
  };
  if (state.invalid || (config.secure_locks !== undefined && !ids)) {
    try { await showInvalid(); } catch { /* The lock remains closed if a dialog cannot be shown. */ }
    return false;
  }
  if (!state.requiresUnlock) return !state.blocked;
  if (state.lock) {
    if (Date.now() < retryState.retryUntil) return false;
    try {
      const helpers: any = await (window as any).loadCardHelpers();
      const lock = state.lock;
      const code = lock.code ?? lock.pin;
      if (code !== undefined && code !== null && String(code) !== "") {
        const dialog = config.code_dialog ?? {};
        const entered = await helpers.showEnterCodeDialog(anchor, {
          codeFormat: /^\d+$/.test(String(code)) ? "number" : "text",
          ...(dialog.title !== undefined && { title: dialog.title }),
          ...(dialog.submit_text !== undefined && { submitText: dialog.submit_text }),
          ...(dialog.cancel_text !== undefined && { cancelText: dialog.cancel_text }),
        });
        if (entered === null) return false;
        if (String(entered) !== String(code)) {
          const count = ++retryState.retryCount;
          const reached = lock.max_retries !== undefined && count >= lock.max_retries;
          if (reached) { retryState.retryUntil = Date.now() + (parseDuration(lock.max_retries_delay) ?? 30000); retryState.retryCount = 0; }
          else if (lock.retry_delay) retryState.retryUntil = Date.now() + (parseDuration(lock.retry_delay) ?? 0);
          const dispatch = (action?: Record<string, any>) => {
            if (!action || typeof action.action !== "string") return;
            anchor.dispatchEvent(new CustomEvent("hass-action", { bubbles: true, composed: true,
              detail: { config: { tap_action: withLockActionData(action, createLockActionDataContext(user, count)) }, action: "tap" } }));
          };
          dispatch(lock.retry_action);
          if (reached) dispatch(lock.failed_action);
          await helpers.showAlertDialog(anchor, { title: "Wrong code" });
          return false;
        }
        retryState.retryCount = 0;
      }
      const confirmation = lock.confirmation;
      if (confirmation !== undefined && confirmation !== false) {
        return await helpers.showConfirmationDialog(anchor, {
          title: typeof confirmation === "object" ? confirmation.title : undefined,
          text: typeof confirmation === "string" ? confirmation : typeof confirmation === "object" ? confirmation.text : undefined,
        }) === true;
      }
      return true;
    } catch { return false; }
  }
  if ((state.retryAfter ?? 0) > 0) return false;
  try {
    const helpers: any = await (window as any).loadCardHelpers();
    let entered = "";
    if (state.codeFormat) {
      const dialog = config.code_dialog ?? {};
      const result = await helpers.showEnterCodeDialog(anchor, {
        codeFormat: state.codeFormat,
        ...(dialog.title !== undefined && { title: dialog.title }),
        ...(dialog.submit_text !== undefined && { submitText: dialog.submit_text }),
        ...(dialog.cancel_text !== undefined && { cancelText: dialog.cancel_text }),
      }) as string | null;
      if (result === null) return false;
      entered = String(result);
    }
    const hs = await hass();
    // Home Assistant redacts the `password` field when logging malformed requests.
    let result: any;
    try {
      result = await hs.callWS({ type: "uix/lock/verify", locks: ids, password: entered, browser_id: BrowserID() || "" });
    } catch {
      await showInvalid();
      return false;
    }
    if (result.invalid) {
      await showInvalid();
      return false;
    }
    if (!result.allowed) {
      if (state.codeFormat) await helpers.showAlertDialog(anchor, { title: "Wrong code" });
      return false;
    }
    const confirmation = result.confirmation;
    if (confirmation !== undefined && confirmation !== false) {
      const render = async (value?: string): Promise<string | undefined> => {
        if (value === undefined || !hasTemplate(value)) return value;
        try {
          return await renderLockConfirmationTemplate(value, templateVariables);
        } catch (error) {
          console.error("UIX: Failed to render lock confirmation template:", error);
          throw error;
        }
      };
      const confirmed = await helpers.showConfirmationDialog(anchor, {
        title: await render(typeof confirmation === "object" ? confirmation.title : undefined),
        text: await render(typeof confirmation === "string" ? confirmation : typeof confirmation === "object" ? confirmation.text : undefined),
      }) as boolean;
      if (!confirmed) return false;
    }
    return true;
  } catch {
    return false;
  }
};
