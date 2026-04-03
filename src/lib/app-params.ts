const isNode = typeof window === "undefined";

type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

const noopStorage: StorageLike = {
  getItem: () => null,
  setItem: () => {},
};

const storage: StorageLike = isNode ? noopStorage : window.localStorage;

const toSnakeCase = (str: string) => str.replace(/([A-Z])/g, "_$1").toLowerCase();

const getAppParamValue = (
  paramName: string,
  { defaultValue = undefined, removeFromUrl = false }: { defaultValue?: string; removeFromUrl?: boolean } = {}
) => {
  if (isNode) {
    return defaultValue ?? null;
  }
  const storageKey = `base44_${toSnakeCase(paramName)}`;
  const urlParams = new URLSearchParams(window.location.search);
  const searchParam = urlParams.get(paramName);
  if (removeFromUrl) {
    urlParams.delete(paramName);
    const newUrl = `${window.location.pathname}${urlParams.toString() ? `?${urlParams.toString()}` : ""}${window.location.hash}`;
    window.history.replaceState({}, document.title, newUrl);
  }
  if (searchParam) {
    storage.setItem(storageKey, searchParam);
    return searchParam;
  }
  if (defaultValue) {
    storage.setItem(storageKey, defaultValue);
    return defaultValue;
  }
  const storedValue = storage.getItem(storageKey);
  if (storedValue) {
    return storedValue;
  }
  return null;
};

const getAppParams = () => {
  return {
    appId: getAppParamValue("app_id", {
      defaultValue: import.meta.env.VITE_BASE44_APP_ID,
    }),
    serverUrl: getAppParamValue("server_url", {
      defaultValue: import.meta.env.VITE_BASE44_BACKEND_URL,
    }),
    token: getAppParamValue("access_token", { removeFromUrl: true }),
    fromUrl: getAppParamValue("from_url", {
      defaultValue: typeof window !== "undefined" ? window.location.href : "",
    }),
    functionsVersion: getAppParamValue("functions_version"),
  };
};

export const appParams = {
  ...getAppParams(),
};
