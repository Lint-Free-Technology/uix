import { hass } from "./hass";
import { BrowserID } from "./browser_id";
import { getKnownPanelState, getPanelState } from "./panel";

interface CachedTemplate {
  template: string;
  variables: object;
  value: string;
  debug: boolean;
  callbacks: Set<(string) => void>;
  unsubscribe: Promise<() => Promise<void>>;
  cooldownTimeoutID?: number;
  retryTimeoutID?: number;
  retryDelay?: number;
  subscriptionFailed?: boolean;
  error?: RenderTemplateError;
  includesIconVars: boolean;
  includesImageVars?: boolean;
}

interface RenderTemplateResult {
  result: string;
  listeners: any;
}

interface RenderTemplateError {
  error: string;
  level: "ERROR" | "WARNING";
}

(window as any).uix_template_cache =
  (window as any).uix_template_cache || {};

const cachedTemplates: Record<string | symbol, CachedTemplate> = (window as any)
  .uix_template_cache;
const SUBSCRIPTION_RETRY_INITIAL = 5000;
const SUBSCRIPTION_RETRY_MAX = 60000;

function retrySharedSubscription(key: string | symbol, cache: CachedTemplate, connection: any): void {
  if (cachedTemplates[key] !== cache || !cache.subscriptionFailed || !cache.callbacks.size || cache.retryTimeoutID !== undefined) return;
  const delay = cache.retryDelay ?? SUBSCRIPTION_RETRY_INITIAL;
  cache.retryTimeoutID = window.setTimeout(() => {
    cache.retryTimeoutID = undefined;
    if (cachedTemplates[key] !== cache || !cache.callbacks.size) return;
    cache.retryDelay = Math.min(delay * 2, SUBSCRIPTION_RETRY_MAX);
    let subscription: Promise<() => Promise<void>>;
    subscription = Promise.resolve().then(() => connection.subscribeMessage(
      (result: RenderTemplateResult) => {
        if (cachedTemplates[key] === cache && cache.unsubscribe === subscription) template_updated(key, result);
      },
      { type: "render_template", template: cache.template, variables: cache.variables, report_errors: cache.debug }
    ));
    cache.subscriptionFailed = false;
    cache.unsubscribe = subscription;
    watchSharedSubscription(key, cache, connection);
  }, delay);
}

function watchSharedSubscription(key: string | symbol, cache: CachedTemplate, connection: any): void {
  const subscription = cache.unsubscribe;
  void subscription.then(
    () => {
      if (cachedTemplates[key] === cache && cache.unsubscribe === subscription) cache.retryDelay = undefined;
    },
    () => {
      if (cachedTemplates[key] !== cache || cache.unsubscribe !== subscription) return;
      cache.subscriptionFailed = true;
      retrySharedSubscription(key, cache, connection);
    }
  );
}

function template_updated(
  key: string | symbol,
  result: RenderTemplateResult
): Promise<void> {
  const cache = cachedTemplates[key];
  if (!cache) {
    return;
  }
  if ("error" in result) {
    cache.error = result as unknown as RenderTemplateError;
    cache.value = "";
    if (cache.debug) {
      console.groupCollapsed(`UIX: Template ${cache.error.level}`);
      console.log( { 
        template: cache.template, 
        variables: cache.variables, 
        includesIconVars: cache.includesIconVars,
        includesImageVars: cache.includesImageVars,
        value: cache.value,
        error: cache.error
      });
      console.groupEnd();
    }
  } else {
    cache.value = result.result;
    if (cache.debug) {
      console.groupCollapsed("UIX: Template updated");
      console.log( { 
        template: cache.template, 
        variables: cache.variables, 
        includesIconVars: cache.includesIconVars,
        includesImageVars: cache.includesImageVars,
        value: cache.value,
        error: cache.error
      });
      console.groupEnd();
    }
  }
  cache.callbacks.forEach((f) => f(cache.value));
  if (cache.includesIconVars && ! cache.cooldownTimeoutID) {
    const uixCoordinator = (window as any).uixCoordinator;
    if (uixCoordinator?._refreshIconStyles) {
      uixCoordinator._refreshIconStyles(cache.value, cache.debug);
    }
  }
  if (cache.includesImageVars && ! cache.cooldownTimeoutID) {
    const uixCoordinator = (window as any).uixCoordinator;
    if (uixCoordinator?._refreshImageStyles) {
      uixCoordinator._refreshImageStyles(cache.value, cache.debug);
    }
  }
}

export function hasTemplate(str) {
  if (!str) return false;
  return String(str).includes("{%") || String(str).includes("{{");
}

export function standardTemplateVariables(hs: any, variables: Record<string, any> = {}, panelState = getKnownPanelState()): Record<string, any> {
  return {
    user: hs.user.name,
    browser: BrowserID(),
    ...panelState,
    ...variables,
  };
}

/** Render a template once, retaining Home Assistant's unparsed text output. */
export async function render_template_text(template: string, variables: Record<string, any> = {}, includeStandardContext = false): Promise<string> {
  const hs = await hass();
  const result = await hs.callWS({ type: "uix/render_template", template, variables: includeStandardContext ? standardTemplateVariables(hs, variables) : variables });
  if (typeof result !== "string") throw new Error("Home Assistant returned a non-string template result");
  return result;
}

/** Render a template once using the authenticated user's template subscription. */
export async function render_template(template: string, variables: Record<string, any> = {}, includeStandardContext = false): Promise<string> {
  const hs = await hass();
  let subscription: Promise<() => Promise<void>>;
  let timeout: ReturnType<typeof setTimeout>;
  const result = new Promise<string>((resolve, reject) => {
    timeout = setTimeout(() => reject(new Error("Timed out waiting for Home Assistant to render the template")), 15000);
    subscription = Promise.resolve().then(() => hs.connection.subscribeMessage(
      (event: RenderTemplateResult | RenderTemplateError) => {
        if ("error" in event) {
          if (event.level === "WARNING") console.warn("UIX: Template warning:", event.error);
          else reject(new Error(event.error));
        } else if (event.result === null || event.result === undefined || typeof event.result === "object") {
          reject(new Error("Home Assistant returned a non-text template result"));
        } else {
          resolve(String(event.result));
        }
      },
      { type: "render_template", template, variables: includeStandardContext ? standardTemplateVariables(hs, variables) : variables, strict: true, report_errors: true }
    ));
    subscription.catch(reject);
  });
  try {
    return await result;
  } finally {
    clearTimeout(timeout!);
    void subscription!.then((unsubscribe) => unsubscribe()).catch(() => {});
  }
}

export async function bind_template(
  callback: (string) => void,
  template: string,
  variables: object,
  defaultValue = "",
  useKnownPanelState = false,
  awaitSubscription = false,
  nonShared = false
): Promise<void> {
  const hs = await hass();
  const panelState = useKnownPanelState ? getKnownPanelState() : await getPanelState();
  const connection = hs.connection;

  variables = standardTemplateVariables(hs, variables, panelState);

  const cacheKey = nonShared ? Symbol("UIX non-shared template") : JSON.stringify([template, variables]);
  let cache = cachedTemplates[cacheKey];
  if (!cache) {
    let debug = false;
    unbind_template(callback);
    callback(defaultValue);

    const includesIconVars =
      template.includes("--uix-icon-for-") || template.includes("--uix-icon-color-for-");
    const includesImageVars =
      template.includes("--uix-image-for-");

    if (template.includes("uix.debug") || template.includes("card_mod.debug")) {
      debug = true;
      console.groupCollapsed("UIX: Binding template");
      console.log( { 
        template, 
        variables,
        includesIconVars,
        includesImageVars
      });
      console.groupEnd();
    }

    let subscription: Promise<() => Promise<void>>;
    cachedTemplates[cacheKey] = cache = {
      template,
      variables,
      value: "",
      callbacks: new Set([callback]),
      debug,
      unsubscribe: subscription = connection.subscribeMessage(
        (result: RenderTemplateResult) => {
          if (cachedTemplates[cacheKey] === cache && cache.unsubscribe === subscription) template_updated(cacheKey, result);
        },
        {
          type: "render_template",
          template,
          variables,
          report_errors: debug,
        }
      ),
      includesIconVars,
      includesImageVars,
    };
    if (!nonShared) watchSharedSubscription(cacheKey, cache, connection);
  } else {
    if (cache.debug) {
      console.groupCollapsed("UIX: Reusing template");
      console.log( { 
        template: cache.template, 
        variables: cache.variables, 
        includesIconVars: cache.includesIconVars,
        includesImageVars: cache.includesImageVars,
        value: cache.value,
        error: cache.error
      });
      console.groupEnd();
    }
    if (!cache.callbacks.has(callback)) unbind_template(callback);
    callback(cache.value);
    cache.callbacks.add(callback);
    cache.cooldownTimeoutID && clearTimeout(cache.cooldownTimeoutID);
    cache.cooldownTimeoutID = undefined;
    if (!nonShared) retrySharedSubscription(cacheKey, cache, connection);
  }
  if (awaitSubscription) {
    try {
      await cache.unsubscribe;
    } catch (error) {
      if (nonShared && cachedTemplates[cacheKey] === cache) delete cachedTemplates[cacheKey];
      throw error;
    }
  }
}

export function unbind_template(
  callback: (string) => void,
  immediate = false
): void {
  for (const key of Reflect.ownKeys(cachedTemplates)) {
    const cache = cachedTemplates[key];
    if (cache.callbacks.has(callback)) {
      cache.callbacks.delete(callback);
      if (cache.callbacks.size == 0) {
        if (cache.retryTimeoutID !== undefined) {
          window.clearTimeout(cache.retryTimeoutID);
          cache.retryTimeoutID = undefined;
        }
        if (cache.debug && !immediate && !document.hidden) {
          console.groupCollapsed(
            "UIX: Template unbound and will be unsubscribed after cooldown"
          );
          console.log( { 
            template: cache.template, 
            variables: cache.variables,
            includesIconVars: cache.includesIconVars,
            includesImageVars: cache.includesImageVars,
          });
          console.groupEnd();
        }
        // When hidden partial-panel-resolver disconnects the view
        // The app may also be suspending so we can't delay unsubscribe as it won't happen until 
        // after hass.connection is suspended causing the unsubscribe to never happen and lead to duplicate subscriptions 
        // which will match the same template and variables and cause multiple callbacks to be called for the same template update.
        // So when document is hidden we unsubscribe immediately instead of waiting for the cooldown.
        if (immediate || document.hidden) {
          delete cachedTemplates[key];
          if (cache.debug) {
            console.groupCollapsed("UIX: Unsubscribing template immediately");
            console.log( {
              template: cache.template,
              variables: cache.variables,
              includesIconVars: cache.includesIconVars,
              includesImageVars: cache.includesImageVars,
            });
            console.groupEnd();
          }
          cache.unsubscribe.then((unsubscribe) => unsubscribe(), () => {});
          return;
        }
        cache.cooldownTimeoutID = window.setTimeout(
          unsubscribe_template,
          20000,
          key
        );
      }
      break;
    }
  }
}

async function unsubscribe_template(key: string | symbol) {
  const cache = cachedTemplates[key];
  if (!cache) return;
  if (cache.cooldownTimeoutID) {
    clearTimeout(cache.cooldownTimeoutID);
  }
  if (cache.debug) {
    console.groupCollapsed("UIX: Unsubscribing template after cooldown");
    console.log( { 
      template: cache.template, 
      variables: cache.variables,
      includesIconVars: cache.includesIconVars,
      includesImageVars: cache.includesImageVars,
    });
    console.groupEnd();
  }
  delete cachedTemplates[key];
  try {
    await (await cache.unsubscribe)();
  } catch (_error) {
    // A failed subscription has nothing to unsubscribe.
  }
}
