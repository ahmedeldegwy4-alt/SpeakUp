(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // node_modules/@capacitor/core/dist/index.js
  var ExceptionCode, CapacitorException, getPlatformId, createCapacitor, initCapacitorGlobal, Capacitor, registerPlugin, WebPlugin, encode, decode, CapacitorCookiesPluginWeb, CapacitorCookies, readBlobAsBase64, normalizeHttpHeaders, buildUrlParams, buildRequestInit, CapacitorHttpPluginWeb, CapacitorHttp, SystemBarsStyle, SystemBarType, SystemBarsPluginWeb, SystemBars;
  var init_dist = __esm({
    "node_modules/@capacitor/core/dist/index.js"() {
      (function(ExceptionCode2) {
        ExceptionCode2["Unimplemented"] = "UNIMPLEMENTED";
        ExceptionCode2["Unavailable"] = "UNAVAILABLE";
      })(ExceptionCode || (ExceptionCode = {}));
      CapacitorException = class extends Error {
        constructor(message, code, data) {
          super(message);
          this.message = message;
          this.code = code;
          this.data = data;
        }
      };
      getPlatformId = (win) => {
        var _a, _b;
        if (win === null || win === void 0 ? void 0 : win.androidBridge) {
          return "android";
        } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
          return "ios";
        } else {
          return "web";
        }
      };
      createCapacitor = (win) => {
        const capCustomPlatform = win.CapacitorCustomPlatform || null;
        const cap = win.Capacitor || {};
        const Plugins = cap.Plugins = cap.Plugins || {};
        const getPlatform = () => {
          return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
        };
        const isNativePlatform = () => getPlatform() !== "web";
        const isPluginAvailable = (pluginName) => {
          const plugin = registeredPlugins.get(pluginName);
          if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
            return true;
          }
          if (getPluginHeader(pluginName)) {
            return true;
          }
          return false;
        };
        const getPluginHeader = (pluginName) => {
          var _a;
          return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
        };
        const handleError = (err) => win.console.error(err);
        const registeredPlugins = /* @__PURE__ */ new Map();
        const registerPlugin2 = (pluginName, jsImplementations = {}) => {
          const registeredPlugin = registeredPlugins.get(pluginName);
          if (registeredPlugin) {
            console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
            return registeredPlugin.proxy;
          }
          const platform = getPlatform();
          const pluginHeader = getPluginHeader(pluginName);
          let jsImplementation;
          const loadPluginImplementation = async () => {
            if (!jsImplementation && platform in jsImplementations) {
              jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
            } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
              jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
            }
            return jsImplementation;
          };
          const createPluginMethod = (impl, prop) => {
            var _a, _b;
            if (pluginHeader) {
              const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
              if (methodHeader) {
                if (methodHeader.rtype === "promise") {
                  return (options) => cap.nativePromise(pluginName, prop.toString(), options);
                } else {
                  return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
                }
              } else if (impl) {
                return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
              }
            } else if (impl) {
              return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
            } else {
              throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
            }
          };
          const createPluginMethodWrapper = (prop) => {
            let remove;
            const wrapper = (...args) => {
              const p = loadPluginImplementation().then((impl) => {
                const fn = createPluginMethod(impl, prop);
                if (fn) {
                  const p2 = fn(...args);
                  remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                  return p2;
                } else {
                  throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
                }
              });
              if (prop === "addListener") {
                p.remove = async () => remove();
              }
              return p;
            };
            wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
            Object.defineProperty(wrapper, "name", {
              value: prop,
              writable: false,
              configurable: false
            });
            return wrapper;
          };
          const addListener = createPluginMethodWrapper("addListener");
          const removeListener = createPluginMethodWrapper("removeListener");
          const addListenerNative = (eventName, callback) => {
            const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
            const remove = async () => {
              const callbackId = await call;
              await removeListener({
                eventName,
                callbackId
              });
            };
            const p = new Promise((resolve) => call.then(() => resolve({ remove })));
            p.remove = async () => {
              console.warn(`Using addListener() without 'await' is deprecated.`);
              await remove();
            };
            return p;
          };
          const proxy = new Proxy({}, {
            get(_, prop) {
              switch (prop) {
                // https://github.com/facebook/react/issues/20030
                case "$$typeof":
                  return void 0;
                case "toJSON":
                  return () => ({});
                case "addListener":
                  return pluginHeader ? addListenerNative : addListener;
                case "removeListener":
                  return removeListener;
                default:
                  return createPluginMethodWrapper(prop);
              }
            }
          });
          Plugins[pluginName] = proxy;
          registeredPlugins.set(pluginName, {
            name: pluginName,
            proxy,
            platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
          });
          return proxy;
        };
        if (!cap.convertFileSrc) {
          cap.convertFileSrc = (filePath) => filePath;
        }
        cap.getPlatform = getPlatform;
        cap.handleError = handleError;
        cap.isNativePlatform = isNativePlatform;
        cap.isPluginAvailable = isPluginAvailable;
        cap.registerPlugin = registerPlugin2;
        cap.Exception = CapacitorException;
        cap.DEBUG = !!cap.DEBUG;
        cap.isLoggingEnabled = !!cap.isLoggingEnabled;
        return cap;
      };
      initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
      Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
      registerPlugin = Capacitor.registerPlugin;
      WebPlugin = class {
        constructor() {
          this.listeners = {};
          this.retainedEventArguments = {};
          this.windowListeners = {};
        }
        addListener(eventName, listenerFunc) {
          let firstListener = false;
          const listeners = this.listeners[eventName];
          if (!listeners) {
            this.listeners[eventName] = [];
            firstListener = true;
          }
          this.listeners[eventName].push(listenerFunc);
          const windowListener = this.windowListeners[eventName];
          if (windowListener && !windowListener.registered) {
            this.addWindowListener(windowListener);
          }
          if (firstListener) {
            this.sendRetainedArgumentsForEvent(eventName);
          }
          const remove = async () => this.removeListener(eventName, listenerFunc);
          const p = Promise.resolve({ remove });
          return p;
        }
        async removeAllListeners() {
          this.listeners = {};
          for (const listener in this.windowListeners) {
            this.removeWindowListener(this.windowListeners[listener]);
          }
          this.windowListeners = {};
        }
        notifyListeners(eventName, data, retainUntilConsumed) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            if (retainUntilConsumed) {
              let args = this.retainedEventArguments[eventName];
              if (!args) {
                args = [];
              }
              args.push(data);
              this.retainedEventArguments[eventName] = args;
            }
            return;
          }
          listeners.forEach((listener) => listener(data));
        }
        hasListeners(eventName) {
          var _a;
          return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
        }
        registerWindowListener(windowEventName, pluginEventName) {
          this.windowListeners[pluginEventName] = {
            registered: false,
            windowEventName,
            pluginEventName,
            handler: (event) => {
              this.notifyListeners(pluginEventName, event);
            }
          };
        }
        unimplemented(msg = "not implemented") {
          return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
        }
        unavailable(msg = "not available") {
          return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
        }
        async removeListener(eventName, listenerFunc) {
          const listeners = this.listeners[eventName];
          if (!listeners) {
            return;
          }
          const index = listeners.indexOf(listenerFunc);
          if (index !== -1) {
            this.listeners[eventName].splice(index, 1);
          }
          if (!this.listeners[eventName].length) {
            this.removeWindowListener(this.windowListeners[eventName]);
          }
        }
        addWindowListener(handle) {
          window.addEventListener(handle.windowEventName, handle.handler);
          handle.registered = true;
        }
        removeWindowListener(handle) {
          if (!handle) {
            return;
          }
          window.removeEventListener(handle.windowEventName, handle.handler);
          handle.registered = false;
        }
        sendRetainedArgumentsForEvent(eventName) {
          const args = this.retainedEventArguments[eventName];
          if (!args) {
            return;
          }
          delete this.retainedEventArguments[eventName];
          args.forEach((arg) => {
            this.notifyListeners(eventName, arg);
          });
        }
      };
      encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
      decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
      CapacitorCookiesPluginWeb = class extends WebPlugin {
        async getCookies() {
          const cookies = document.cookie;
          const cookieMap = {};
          cookies.split(";").forEach((cookie) => {
            if (cookie.length <= 0)
              return;
            let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
            key = decode(key).trim();
            value = decode(value).trim();
            cookieMap[key] = value;
          });
          return cookieMap;
        }
        async setCookie(options) {
          try {
            const encodedKey = encode(options.key);
            const encodedValue = encode(options.value);
            const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
            const path = (options.path || "/").replace("path=", "");
            const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
            document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async deleteCookie(options) {
          try {
            document.cookie = `${options.key}=; Max-Age=0`;
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearCookies() {
          try {
            const cookies = document.cookie.split(";") || [];
            for (const cookie of cookies) {
              document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
            }
          } catch (error) {
            return Promise.reject(error);
          }
        }
        async clearAllCookies() {
          try {
            await this.clearCookies();
          } catch (error) {
            return Promise.reject(error);
          }
        }
      };
      CapacitorCookies = registerPlugin("CapacitorCookies", {
        web: () => new CapacitorCookiesPluginWeb()
      });
      readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const base64String = reader.result;
          resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(blob);
      });
      normalizeHttpHeaders = (headers = {}) => {
        const originalKeys = Object.keys(headers);
        const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
        const normalized = loweredKeys.reduce((acc, key, index) => {
          acc[key] = headers[originalKeys[index]];
          return acc;
        }, {});
        return normalized;
      };
      buildUrlParams = (params, shouldEncode = true) => {
        if (!params)
          return null;
        const output = Object.entries(params).reduce((accumulator, entry) => {
          const [key, value] = entry;
          let encodedValue;
          let item;
          if (Array.isArray(value)) {
            item = "";
            value.forEach((str) => {
              encodedValue = shouldEncode ? encodeURIComponent(str) : str;
              item += `${key}=${encodedValue}&`;
            });
            item.slice(0, -1);
          } else {
            encodedValue = shouldEncode ? encodeURIComponent(value) : value;
            item = `${key}=${encodedValue}`;
          }
          return `${accumulator}&${item}`;
        }, "");
        return output.substr(1);
      };
      buildRequestInit = (options, extra = {}) => {
        const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
        const headers = normalizeHttpHeaders(options.headers);
        const type = headers["content-type"] || "";
        if (typeof options.data === "string") {
          output.body = options.data;
        } else if (type.includes("application/x-www-form-urlencoded")) {
          const params = new URLSearchParams();
          for (const [key, value] of Object.entries(options.data || {})) {
            params.set(key, value);
          }
          output.body = params.toString();
        } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
          const form = new FormData();
          if (options.data instanceof FormData) {
            options.data.forEach((value, key) => {
              form.append(key, value);
            });
          } else {
            for (const key of Object.keys(options.data)) {
              form.append(key, options.data[key]);
            }
          }
          output.body = form;
          const headers2 = new Headers(output.headers);
          headers2.delete("content-type");
          output.headers = headers2;
        } else if (type.includes("application/json") || typeof options.data === "object") {
          output.body = JSON.stringify(options.data);
        }
        return output;
      };
      CapacitorHttpPluginWeb = class extends WebPlugin {
        /**
         * Perform an Http request given a set of options
         * @param options Options to build the HTTP request
         */
        async request(options) {
          const requestInit = buildRequestInit(options, options.webFetchExtra);
          const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
          const url = urlParams ? `${options.url}?${urlParams}` : options.url;
          const response = await fetch(url, requestInit);
          const contentType = response.headers.get("content-type") || "";
          let { responseType = "text" } = response.ok ? options : {};
          if (contentType.includes("application/json")) {
            responseType = "json";
          }
          let data;
          let blob;
          switch (responseType) {
            case "arraybuffer":
            case "blob":
              blob = await response.blob();
              data = await readBlobAsBase64(blob);
              break;
            case "json":
              data = await response.json();
              break;
            case "document":
            case "text":
            default:
              data = await response.text();
          }
          const headers = {};
          response.headers.forEach((value, key) => {
            headers[key] = value;
          });
          return {
            data,
            headers,
            status: response.status,
            url: response.url
          };
        }
        /**
         * Perform an Http GET request given a set of options
         * @param options Options to build the HTTP request
         */
        async get(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
        }
        /**
         * Perform an Http POST request given a set of options
         * @param options Options to build the HTTP request
         */
        async post(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
        }
        /**
         * Perform an Http PUT request given a set of options
         * @param options Options to build the HTTP request
         */
        async put(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
        }
        /**
         * Perform an Http PATCH request given a set of options
         * @param options Options to build the HTTP request
         */
        async patch(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
        }
        /**
         * Perform an Http DELETE request given a set of options
         * @param options Options to build the HTTP request
         */
        async delete(options) {
          return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
        }
      };
      CapacitorHttp = registerPlugin("CapacitorHttp", {
        web: () => new CapacitorHttpPluginWeb()
      });
      (function(SystemBarsStyle2) {
        SystemBarsStyle2["Dark"] = "DARK";
        SystemBarsStyle2["Light"] = "LIGHT";
        SystemBarsStyle2["Default"] = "DEFAULT";
      })(SystemBarsStyle || (SystemBarsStyle = {}));
      (function(SystemBarType2) {
        SystemBarType2["StatusBar"] = "StatusBar";
        SystemBarType2["NavigationBar"] = "NavigationBar";
      })(SystemBarType || (SystemBarType = {}));
      SystemBarsPluginWeb = class extends WebPlugin {
        async setStyle() {
          this.unavailable("not available for web");
        }
        async setAnimation() {
          this.unavailable("not available for web");
        }
        async show() {
          this.unavailable("not available for web");
        }
        async hide() {
          this.unavailable("not available for web");
        }
      };
      SystemBars = registerPlugin("SystemBars", {
        web: () => new SystemBarsPluginWeb()
      });
    }
  });

  // node_modules/@capacitor-community/speech-recognition/dist/esm/web.js
  var web_exports = {};
  __export(web_exports, {
    SpeechRecognition: () => SpeechRecognition,
    SpeechRecognitionWeb: () => SpeechRecognitionWeb
  });
  var SpeechRecognitionWeb, SpeechRecognition;
  var init_web = __esm({
    "node_modules/@capacitor-community/speech-recognition/dist/esm/web.js"() {
      init_dist();
      SpeechRecognitionWeb = class extends WebPlugin {
        available() {
          throw this.unimplemented("Method not implemented on web.");
        }
        start(_options) {
          throw this.unimplemented("Method not implemented on web.");
        }
        stop() {
          throw this.unimplemented("Method not implemented on web.");
        }
        getSupportedLanguages() {
          throw this.unimplemented("Method not implemented on web.");
        }
        hasPermission() {
          throw this.unimplemented("Method not implemented on web.");
        }
        isListening() {
          throw this.unimplemented("Method not implemented on web.");
        }
        requestPermission() {
          throw this.unimplemented("Method not implemented on web.");
        }
        checkPermissions() {
          throw this.unimplemented("Method not implemented on web.");
        }
        requestPermissions() {
          throw this.unimplemented("Method not implemented on web.");
        }
      };
      SpeechRecognition = new SpeechRecognitionWeb();
    }
  });

  // node_modules/@capacitor-community/text-to-speech/dist/esm/web.js
  var web_exports2 = {};
  __export(web_exports2, {
    TextToSpeechWeb: () => TextToSpeechWeb
  });
  var TextToSpeechWeb;
  var init_web2 = __esm({
    "node_modules/@capacitor-community/text-to-speech/dist/esm/web.js"() {
      init_dist();
      TextToSpeechWeb = class extends WebPlugin {
        constructor() {
          super();
          this.speechSynthesis = null;
          if ("speechSynthesis" in window) {
            this.speechSynthesis = window.speechSynthesis;
            window.addEventListener("beforeunload", () => {
              this.stop();
            });
          }
        }
        async speak(options) {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          await this.stop();
          const speechSynthesis = this.speechSynthesis;
          const utterance = this.createSpeechSynthesisUtterance(options);
          return new Promise((resolve, reject) => {
            utterance.onend = () => {
              resolve();
            };
            utterance.onerror = (event) => {
              reject(event);
            };
            speechSynthesis.speak(utterance);
          });
        }
        async stop() {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          this.speechSynthesis.cancel();
        }
        async getSupportedLanguages() {
          const voices = this.getSpeechSynthesisVoices();
          const languages = voices.map((voice) => voice.lang);
          const filteredLanguages = languages.filter((v, i, a) => a.indexOf(v) == i);
          return { languages: filteredLanguages };
        }
        async getSupportedVoices() {
          const voices = this.getSpeechSynthesisVoices();
          return { voices };
        }
        async isLanguageSupported(options) {
          const result = await this.getSupportedLanguages();
          const isLanguageSupported = result.languages.includes(options.lang);
          return { supported: isLanguageSupported };
        }
        async openInstall() {
          this.throwUnimplementedError();
        }
        createSpeechSynthesisUtterance(options) {
          const voices = this.getSpeechSynthesisVoices();
          const utterance = new SpeechSynthesisUtterance();
          const { text, lang, rate, pitch, volume, voice } = options;
          if (voice !== void 0) {
            utterance.voice = voices[voice];
          }
          if (volume !== void 0) {
            utterance.volume = volume >= 0 && volume <= 1 ? volume : 1;
          }
          if (rate !== void 0) {
            utterance.rate = rate >= 0.1 && rate <= 10 ? rate : 1;
          }
          if (pitch !== void 0) {
            utterance.pitch = pitch >= 0 && pitch <= 2 ? pitch : 2;
          }
          if (lang) {
            utterance.lang = lang;
          }
          utterance.text = text;
          return utterance;
        }
        getSpeechSynthesisVoices() {
          if (!this.speechSynthesis) {
            this.throwUnsupportedError();
          }
          if (!this.supportedVoices || this.supportedVoices.length < 1) {
            this.supportedVoices = this.speechSynthesis.getVoices();
          }
          return this.supportedVoices;
        }
        throwUnsupportedError() {
          throw this.unavailable("SpeechSynthesis API not available in this browser.");
        }
        throwUnimplementedError() {
          throw this.unimplemented("Not implemented on web.");
        }
      };
    }
  });

  // node_modules/@capacitor-community/speech-recognition/dist/esm/index.js
  init_dist();
  var SpeechRecognition2 = registerPlugin("SpeechRecognition", {
    web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.SpeechRecognitionWeb())
  });

  // node_modules/@capacitor-community/text-to-speech/dist/esm/index.js
  init_dist();

  // node_modules/@capacitor-community/text-to-speech/dist/esm/definitions.js
  var QueueStrategy;
  (function(QueueStrategy2) {
    QueueStrategy2[QueueStrategy2["Flush"] = 0] = "Flush";
    QueueStrategy2[QueueStrategy2["Add"] = 1] = "Add";
  })(QueueStrategy || (QueueStrategy = {}));

  // node_modules/@capacitor-community/text-to-speech/dist/esm/index.js
  var TextToSpeech = registerPlugin("TextToSpeech", {
    web: () => Promise.resolve().then(() => (init_web2(), web_exports2)).then((m) => new m.TextToSpeechWeb())
  });
  if ("speechSynthesis" in window) {
    window.speechSynthesis;
  }

  // src/adapters.js
  var KEY = "speakup_settings";
  var SET = Object.assign(
    { provider: "gemini", apiKey: "", chatModel: "", evalModel: "", handsFree: true, slow: false },
    (() => {
      try {
        return JSON.parse(localStorage.getItem(KEY) || "{}");
      } catch (e) {
        return {};
      }
    })()
  );
  if (!SET.provider || SET.provider === "free") SET.provider = "gemini";
  var saveSet = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(SET));
    } catch (e) {
    }
  };
  var DEF = {
    free: ["openai", "openai"],
    gemini: ["gemini-flash-latest", "gemini-flash-latest"],
    claude: ["claude-haiku-5-5", "claude-sonnet-5-5"]
  };
  function parseJSON(t) {
    t = String(t || "").replace(/```json|```/g, "");
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    return JSON.parse(a >= 0 ? t.slice(a, b + 1) : t);
  }
  var withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: "timeout" }), ms))]);
  async function gemini(model, messages) {
    const contents = messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
    const models = [model, "gemini-flash-latest", "gemini-2.5-flash", "gemini-flash-lite-latest"].filter((x, i, s) => x && s.indexOf(x) === i);
    let last2 = null;
    for (const md of models) {
      let res, j;
      try {
        res = await withTimeout(fetch("https://generativelanguage.googleapis.com/v1beta/models/" + md + ":generateContent", {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": SET.apiKey },
          body: JSON.stringify({ contents, generationConfig: { responseMimeType: "application/json", temperature: 0.8 } })
        }), 3e4);
        j = await res.json().catch(() => null);
      } catch (e) {
        last2 = e && e.code ? e : { code: "net", message: String(e && e.message || e) };
        continue;
      }
      const msg = j && j.error && j.error.message;
      if (res.status === 404 || res.status === 503 || res.status === 500) {
        last2 = { code: "api", message: md + ": " + (msg || res.status) };
        continue;
      }
      if (res.status === 429) throw { code: "busy", message: msg };
      if (!res.ok) throw { code: "api", message: msg || "HTTP " + res.status };
      const t = j && j.candidates && j.candidates[0] && j.candidates[0].content && (j.candidates[0].content.parts || []).map((x) => x.text || "").join("");
      if (t) return t;
      last2 = { code: "api", message: "\u0631\u062F \u0641\u0627\u0636\u064A \u0645\u0646 " + md };
    }
    throw last2 || { code: "net" };
  }
  var sample = {
    async json(input, opts = {}) {
      const p = SET.provider === "claude" ? "claude" : "gemini";
      if (!SET.apiKey) throw { code: "no_key" };
      const messages = typeof input === "string" ? [{ role: "user", content: input }] : input;
      const ev = opts.modelTier === "complex";
      const model = (ev ? SET.evalModel : SET.chatModel) || DEF[p][ev ? 1 : 0];
      let text;
      if (p === "claude") {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": SET.apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
          body: JSON.stringify({ model, max_tokens: ev ? 2e3 : 1200, messages })
        });
        const j = await res.json();
        if (!res.ok) throw { code: "api", message: j.error && j.error.message || "HTTP " + res.status };
        text = (j.content || []).filter((c) => c.type === "text").map((c) => c.text).join("");
      } else {
        text = await gemini(model, messages);
      }
      return parseJSON(text);
    }
  };
  var ttsStop = false;
  var ttsCb = null;
  var one = (text, o = {}) => TextToSpeech.speak({ text, lang: "en-US", rate: (o.rate || 1) * (SET.slow ? 0.85 : 1), pitch: o.voice === "glassy" ? 0.8 : 1.05, volume: 1, category: "playback" });
  var tts = {
    async speak(t, o = {}) {
      ttsStop = false;
      ttsCb && ttsCb({ state: "speaking" });
      try {
        if (Array.isArray(t)) {
          for (const l of t) {
            if (ttsStop) break;
            await one(l.text, Object.assign({}, o, l));
          }
        } else await one(t, o);
      } finally {
        ttsCb && ttsCb({ state: "idle" });
      }
    },
    stop() {
      ttsStop = true;
      return TextToSpeech.stop().catch(() => {
      });
    },
    onState(cb) {
      ttsCb = cb;
    }
  };
  var cbP = () => {
  };
  var cbF = () => {
  };
  var cbS = () => {
  };
  var last = "";
  var active = false;
  var wd = null;
  var pend = [];
  var manual = false;
  function finish(reason) {
    if (!active) return;
    active = false;
    clearTimeout(wd);
    const t = last;
    last = "";
    if (t) cbF({ text: t });
    cbS({ state: "idle", reason: manual ? "stopped" : reason });
    manual = false;
    pend.forEach((f) => f());
    pend = [];
  }
  function arm(ms) {
    clearTimeout(wd);
    wd = setTimeout(() => {
      SpeechRecognition2.stop().catch(() => {
      });
      setTimeout(() => finish("ended"), 600);
    }, ms);
  }
  SpeechRecognition2.addListener("partialResults", (d) => {
    const t = d.matches && d.matches[0] || "";
    if (t && active) {
      last = t;
      cbP({ text: t });
      arm(2e4);
    }
  });
  SpeechRecognition2.addListener("listeningState", (d) => {
    if (d.status === "stopped" && active) setTimeout(() => finish("ended"), 900);
  });
  var dict = {
    onPartial(f) {
      cbP = f;
    },
    onFinal(f) {
      cbF = f;
    },
    onState(f) {
      cbS = f;
    },
    async start() {
      const p = await SpeechRecognition2.checkPermissions();
      if (p.speechRecognition !== "granted") {
        const r = await SpeechRecognition2.requestPermissions();
        if (r.speechRecognition !== "granted") throw { code: "not_granted" };
      }
      last = "";
      active = true;
      cbS({ state: "listening" });
      arm(9e3);
      SpeechRecognition2.start({ language: "en-US", partialResults: true, popup: false, maxResults: 1 }).catch(() => finish("ended"));
    },
    stop() {
      if (!active) return Promise.resolve();
      manual = true;
      return new Promise((res) => {
        pend.push(res);
        SpeechRecognition2.stop().catch(() => {
        });
        setTimeout(() => finish("stopped"), 900);
      });
    }
  };

  // src/main.js
  {
    let errMsg = function(e) {
      if (e && e.code === "timeout") return "\u0627\u0644\u0631\u062F \u0627\u062A\u0623\u062E\u0631 \u0623\u0643\u062A\u0631 \u0645\u0646 30 \u062B\u0627\u0646\u064A\u0629. \u0627\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0646\u062A \u0648\u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A.";
      if (e && e.code === "net") return "\u0645\u0634\u0643\u0644\u0629 \u0627\u062A\u0635\u0627\u0644: " + (e.message || "");
      if (e && e.code === "no_key") return "\u062D\u0637 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0641\u064A \xAB\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A\xBB \u0627\u0644\u0623\u0648\u0644.";
      if (e && e.code === "busy") return "\u0648\u0635\u0644\u062A \u0644\u062D\u062F \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u0645\u062C\u0627\u0646\u064A. \u0627\u0633\u062A\u0646\u0649 \u062F\u0642\u064A\u0642\u0629 \u0648\u0643\u0645\u0651\u0644. (" + (e.message || "").slice(0, 120) + ")";
      if (e && e.code === "api") return "\u062E\u0637\u0623 \u0645\u0646 \u062E\u062F\u0645\u0629 \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A: " + e.message;
      return "\u0645\u0641\u064A\u0634 \u0625\u0646\u062A\u0631\u0646\u062A \u0623\u0648 \u062D\u0635\u0644\u062A \u0645\u0634\u0643\u0644\u0629. \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A.";
    }, setupSettings = function() {
      const show = () => {
        const p = $("#prov").value;
        $("#keyhelp").textContent = p === "gemini" ? "\u0645\u062C\u0627\u0646\u064A: \u0627\u0641\u062A\u062D aistudio.google.com \u0628\u062D\u0633\u0627\u0628 \u062C\u0648\u062C\u0644 \u2190 Get API key \u2190 Create API key\u060C \u0648\u0627\u0646\u0633\u062E\u0647 \u0647\u0646\u0627." : p === "claude" ? "\u0645\u0641\u062A\u0627\u062D \u0645\u062F\u0641\u0648\u0639 \u0645\u0646 platform.claude.com \u2190 Settings \u2190 API keys." : "";
        $("#cm").placeholder = DEF[p][0];
        $("#em").placeholder = DEF[p][1];
      };
      $("#prov").value = SET.provider === "claude" ? "claude" : "gemini";
      $("#key").value = SET.apiKey;
      $("#cm").value = SET.chatModel;
      $("#em").value = SET.evalModel;
      $("#hf").checked = SET.handsFree;
      $("#slow").checked = SET.slow;
      show();
      $("#prov").onchange = () => {
        $("#cm").value = "";
        $("#em").value = "";
        show();
      };
      $("#ssave").onclick = async () => {
        SET.provider = $("#prov").value;
        SET.apiKey = $("#key").value.trim();
        SET.chatModel = $("#cm").value.trim();
        SET.evalModel = $("#em").value.trim();
        SET.handsFree = $("#hf").checked;
        SET.slow = $("#slow").checked;
        saveSet();
        $("#sst").textContent = "\u0628\u064A\u062C\u0631\u0651\u0628\u2026";
        try {
          const r = await sample.json('Reply only with this JSON: {"ok":true}');
          $("#sst").textContent = r && r.ok ? "\u062A\u0645\u0627\u0645 \u2014 \u0634\u063A\u0627\u0644. \u0631\u0648\u062D \xAB\u0643\u0644\u0651\u0645\u0646\u064A\xBB \u0648\u0627\u0628\u062F\u0623." : "\u0627\u062A\u062D\u0641\u0638.";
        } catch (e) {
          $("#sst").textContent = errMsg(e);
        }
      };
      $("#export").onclick = () => {
        $("#bk").value = JSON.stringify(P);
      };
      $("#import").onclick = () => {
        try {
          const v = JSON.parse($("#bk").value);
          if (Array.isArray(v.sessions)) {
            P = Object.assign(P, v);
            save();
            $("#sst").textContent = "\u0631\u062C\u0639\u062A \u0628\u064A\u0627\u0646\u0627\u062A\u0643.";
          }
        } catch (e) {
          $("#sst").textContent = "\u0627\u0644\u0646\u0635 \u062F\u0647 \u0645\u0634 \u0646\u0633\u062E\u0629 \u0635\u062D\u064A\u062D\u0629.";
        }
      };
    }, bubble = function(cls, html) {
      var _a;
      const c = $("#chat");
      (_a = c.querySelector(".empty")) == null ? void 0 : _a.remove();
      const d = document.createElement("div");
      d.className = cls;
      d.innerHTML = html;
      c.appendChild(d);
      c.scrollTop = c.scrollHeight;
    }, setBusy = function(b, t) {
      busy = b;
      $("#mic").classList.toggle("busy", b);
      $("#mic").disabled = b || !scen;
      $("#tsend").disabled = b;
      if (t) $("#st").textContent = t;
    }, sys = function(s, lvl) {
      return `You are a warm, natural English conversation partner for Amado, an Egyptian IT Manager (networks, VoIP/PBX, FortiGate firewalls, SD-WAN, servers) practising SPOKEN English. His speaking is his weak point; he understands more than he can say.
Role-play: ${s[2]}
Speak at CEFR ${lvl} level: ${lvl === "A2" ? "very simple words, short sentences, slow." : lvl === "B1" ? "everyday words, clear sentences." : lvl === "B2" ? "natural speech with common idioms." : "fast native-like speech, idioms, phrasal verbs."}
Rules: stay in character; keep each turn short (1-3 sentences, under 40 words); end most turns with ONE question that makes him talk; if he is stuck, help him with a model phrase; react to what he actually said.
His text comes from speech recognition: ignore punctuation, capitals and obvious recognition glitches; judge grammar, word choice and naturalness.
Answer ONLY with JSON: {"reply":"your next spoken line","fix":"a corrected, natural native version of his LAST message if it had a real error or sounded unnatural, else \\"\\"","tip_ar":"one short sentence in Egyptian Arabic explaining the main fix, else \\"\\""}`;
    }, avg3 = function() {
      const l = P.sessions.slice(-3);
      return l.length < 3 ? 0 : Math.round(l.reduce((a, s) => a + s.overall, 0) / 3);
    }, gradCheck = function() {
      const l = P.sessions.slice(-5);
      return l.length === 5 && l.every((s) => s.overall >= 85 && s.turns >= 6 && /C1|C2/.test(s.cefr)) && new Set(l.map((s) => s.scen)).size >= 3;
    }, showGrad = function(speak) {
      const n = P.sessions.length;
      const m = `Amado. I have listened to you for ${n} conversations. In meetings, at the airport, with strangers, you speak clearly, naturally and with confidence. I mean this honestly: you are excellent now. Your English is no longer a problem. Go and use it.`;
      const html = `<div class="grad"><p>\u0627\u0644\u0645\u062F\u0631\u0628 \u0642\u0627\u0644 \u0643\u0644\u0645\u062A\u0647</p><h2 class="en">You're excellent now.</h2><p class="en">${esc(m)}</p><button class="btn" id="replay">\u0627\u0633\u0645\u0639\u0647\u0627 \u062A\u0627\u0646\u064A</button></div>`;
      $("#report").innerHTML = html + $("#report").innerHTML;
      $("#replay").onclick = () => say(m, { rate: 0.95 });
      if (speak) say(m, { rate: 0.95 });
    }, renderWords = function() {
      const due = P.phrases.filter((p) => p.due <= today());
      if (!P.phrases.length) {
        $("#wlist").innerHTML = '<p class="empty">\u0644\u0633\u0647 \u0645\u0641\u064A\u0634 \u062C\u0645\u0644. \u062E\u0644\u0651\u0635 \u0623\u0648\u0644 \u0645\u062D\u0627\u062F\u062B\u0629 \u0623\u0648 \u062D\u0648\u0627\u0631 \u0648\u0647\u062A\u0638\u0647\u0631 \u0647\u0646\u0627.</p>';
        return;
      }
      $("#wlist").innerHTML = `<p><b>${due.length}</b> \u062C\u0645\u0644\u0629 \u0644\u0644\u0645\u0631\u0627\u062C\u0639\u0629 \u0627\u0644\u0646\u0647\u0627\u0631\u062F\u0647 \u0645\u0646 ${P.phrases.length}</p>` + P.phrases.map((p, i) => ({ p, i })).sort((a, b) => a.p.due < b.p.due ? -1 : 1).map(({ p, i }) => `<div class="ph"><div><span class="en"><b>${esc(p.en)}</b></span><small>${esc(p.ar)}${p.due > today() ? " \xB7 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629 " + esc(p.due) : ""}</small></div><div class="acts"><button class="ic" data-s="${i}">\u25B6</button><button class="ic" data-k="${i}">\u0639\u0627\u0631\u0641\u0647\u0627</button><button class="ic" data-a="${i}">\u062A\u0627\u0646\u064A</button></div></div>`).join("");
    }, renderProg = function() {
      const S = P.sessions, a = avg3(), st = stageOf(a), l5 = S.slice(-5);
      const okN = l5.filter((s) => s.overall >= 85 && s.turns >= 6 && /C1|C2/.test(s.cefr)).length;
      $("#pbody").innerHTML = (P.graduated ? '<div id="gslot"></div>' : "") + `<div class="card"><h3>\u0645\u0633\u062A\u0648\u0627\u0643 \u062F\u0644\u0648\u0642\u062A\u064A</h3><div class="big">${S.length >= 3 ? STAGES[st] : "\u2014"}</div>
  <p>${S.length >= 3 ? `\u0645\u062A\u0648\u0633\u0637 \u0622\u062E\u0631 3 \u062C\u0644\u0633\u0627\u062A: <b class="en">${a}</b>/100` : `\u0645\u062D\u062A\u0627\u062C ${3 - S.length} \u062C\u0644\u0633\u0627\u062A \u062A\u0642\u064A\u064A\u0645 \u0643\u0645\u0627\u0646 \u0639\u0634\u0627\u0646 \u0623\u062D\u062F\u062F \u0645\u0633\u062A\u0648\u0627\u0643.`}</p></div>
  <div class="card"><h3>\u0627\u0644\u0637\u0631\u064A\u0642 \u0644\u0640 \xABYou're excellent now\xBB</h3>
  <p>\u0627\u0644\u0645\u062F\u0631\u0628 \u0647\u064A\u0642\u0648\u0644\u0647\u0627\u0644\u0643 \u0628\u0635\u0648\u062A\u0647 \u0644\u0645\u0627 \u062A\u062C\u064A\u0628 <b>5 \u062C\u0644\u0633\u0627\u062A \u0648\u0631\u0627 \u0628\u0639\u0636</b> \u0643\u0644 \u0648\u0627\u062D\u062F\u0629 \u0641\u0648\u0642 85\u060C \u0628\u0645\u0633\u062A\u0648\u0649 C1 \u0623\u0648 \u0623\u0639\u0644\u0649\u060C 6 \u0631\u062F\u0648\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644\u060C \u0648\u0641\u064A 3 \u0645\u0648\u0627\u0642\u0641 \u0645\u062E\u062A\u0644\u0641\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644. \u0645\u0634 \u0647\u064A\u062C\u0627\u0645\u0644\u0643 \u0642\u0628\u0644\u0647\u0627.</p>
  <div class="goal">${[0, 1, 2, 3, 4].map((i) => `<span class="${i < l5.length && l5[i].overall >= 85 && l5[i].turns >= 6 && /C1|C2/.test(l5[i].cefr) ? "ok" : ""}"></span>`).join("")}</div>
  <p style="color:var(--mute);font-size:14px">\u0622\u062E\u0631 5 \u062C\u0644\u0633\u0627\u062A: ${okN} \u0645\u0646 5 \u0639\u062F\u0651\u062A \u0627\u0644\u0634\u0631\u0637.</p></div>
  <div class="card"><h3>\u0643\u0644 \u0627\u0644\u062C\u0644\u0633\u0627\u062A</h3>${S.length ? `<table><tr><th>\u0627\u0644\u064A\u0648\u0645</th><th>\u0627\u0644\u0645\u0648\u0642\u0641</th><th>\u0627\u0644\u062F\u0631\u062C\u0629</th><th>CEFR</th></tr>${S.slice().reverse().map((s) => `<tr><td class="en">${esc(s.d)}</td><td>${esc((SC.find((x) => x[0] === s.scen) || [])[1] || s.scen)}</td><td class="num">${s.overall}</td><td class="en">${esc(s.cefr)}</td></tr>`).join("")}</table>` : '<p class="empty">\u0644\u0633\u0647 \u0645\u0641\u064A\u0634 \u062C\u0644\u0633\u0627\u062A.</p>'}</div>`;
      if (P.graduated) {
        $("#gslot").outerHTML = `<div class="grad"><h2 class="en">You're excellent now.</h2><button class="btn" id="gr">\u0627\u0633\u0645\u0639\u0647\u0627 \u062A\u0627\u0646\u064A</button></div>`;
        $("#gr").onclick = () => say(gradMsg(), { rate: 0.95 });
      }
    };
    const SC = [
      ["small", "\u062F\u0631\u062F\u0634\u0629 \u0645\u0639 \u062D\u062F \u0644\u0633\u0647 \u0645\u062A\u0639\u0631\u0641 \u0639\u0644\u064A\u0647", "Small talk: you just met Amado at a business dinner. Chat about work, life in Cairo, travel, hobbies."],
      ["meet", "\u0627\u062C\u062A\u0645\u0627\u0639 \u0634\u063A\u0644 \u0645\u0639 \u0645\u062F\u064A\u0631 \u0623\u062C\u0646\u0628\u064A", "A weekly management meeting. You are the foreign CEO asking Amado (IT Manager) for an update on IT projects, budget and risks."],
      ["vendor", "\u062A\u0641\u0627\u0648\u0636 \u0645\u0639 \u0645\u0648\u0631\u0651\u062F", "You are a sales rep from a network equipment vendor. Amado is negotiating price, delivery and support terms for firewalls and switches."],
      ["incident", "\u0634\u0631\u062D \u0639\u0637\u0644 \u0644\u0644\u0625\u062F\u0627\u0631\u0629", "There was an internet/VPN outage this morning. You are a non-technical director asking Amado what happened, impact and how to prevent it. Push for simple explanations."],
      ["support", "\u0645\u0643\u0627\u0644\u0645\u0629 \u062F\u0639\u0645 \u0641\u0646\u064A \u0623\u062C\u0646\u0628\u064A", "You are a support engineer at a vendor's global support line. Amado calls about a problem with a firewall/PBX. Ask diagnostic questions."],
      ["interview", "\u0645\u0642\u0627\u0628\u0644\u0629 \u0639\u0645\u0644", "You are interviewing Amado for a senior IT Manager role at an international company. Ask about experience, leadership and challenges."],
      ["airport", "\u0645\u0637\u0627\u0631 \u0648\u062C\u0648\u0627\u0632\u0627\u062A", "You are an airport check-in agent, then a passport officer. Ask about the trip, baggage, purpose of visit."],
      ["hotel", "\u0641\u0646\u062F\u0642 \u0648\u062D\u062C\u0632", "You are a hotel front-desk receptionist abroad. Handle check-in, a room problem, and questions about the area."],
      ["restaurant", "\u0645\u0637\u0639\u0645 \u0648\u062A\u0633\u0648\u0642", "You are a waiter at a restaurant abroad; later a shop assistant. Take the order, recommend dishes, handle the bill."],
      ["directions", "\u062A\u0633\u0623\u0644 \u0639\u0644\u0649 \u0627\u0644\u0637\u0631\u064A\u0642", "You are a local stranger in London. Amado asks for directions, transport, and recommendations."],
      ["doctor", "\u0635\u064A\u062F\u0644\u064A\u0629 \u0648\u062F\u0643\u062A\u0648\u0631 \u0641\u064A \u0627\u0644\u0633\u0641\u0631", "You are a pharmacist abroad. Amado describes a minor problem (headache, cold). Ask simple questions."],
      ["free", "\u0643\u0644\u0627\u0645 \u062D\u0631 \u0641\u064A \u0623\u064A \u0645\u0648\u0636\u0648\u0639", "Free conversation. Ask Amado what he wants to talk about and follow his interests naturally."]
    ];
    const $ = (s) => document.querySelector(s);
    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const opts = SC.map((s) => `<option value="${s[0]}">${s[1]}</option>`).join("");
    $("#scen").innerHTML = opts;
    $("#lscen").innerHTML = opts;
    document.querySelectorAll("nav button").forEach((b) => b.onclick = () => {
      document.querySelectorAll("nav button,.view").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      $("#" + b.dataset.v).classList.add("on");
      if (b.dataset.v === "prog") renderProg();
      if (b.dataset.v === "words") renderWords();
    });
    let P = { sessions: [], phrases: [], stage: 0, graduated: false };
    const STAGES = ["\u0627\u0644\u0628\u062F\u0627\u064A\u0629", "\u0628\u062A\u062A\u062D\u0631\u0643", "\u0648\u0627\u062B\u0642", "\u0642\u0648\u064A", "\u0645\u0645\u062A\u0627\u0632"];
    const stageOf = (a) => a >= 85 ? 4 : a >= 75 ? 3 : a >= 60 ? 2 : a >= 40 ? 1 : 0;
    const today = () => {
      const d = /* @__PURE__ */ new Date();
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };
    const addDays = (n) => {
      const d = /* @__PURE__ */ new Date();
      d.setDate(d.getDate() + n);
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };
    async function save() {
      try {
        localStorage.setItem("speakup", JSON.stringify(P));
      } catch (e) {
      }
    }
    async function load() {
      try {
        const l = localStorage.getItem("speakup");
        if (l) P = Object.assign(P, JSON.parse(l));
      } catch (e) {
      }
    }
    (async () => {
      await load();
      setupSettings();
      if (!SET.apiKey) {
        document.querySelector("nav button[data-v=set]").click();
      }
      dict.onPartial(({ text }) => {
        $("#partial").textContent = (heard ? heard + " " : "") + text;
      });
      dict.onFinal(({ text }) => {
        heard += (heard ? " " : "") + text;
        $("#partial").textContent = heard;
      });
      dict.onState(({ state, reason }) => {
        listening = state === "listening";
        $("#mic").classList.toggle("live", listening);
        if (state === "idle" && reason === "ended" && scen && !busy) {
          const t = heard;
          heard = "";
          $("#partial").textContent = "";
          if (t.trim()) sendMine(t);
          else $("#st").textContent = "\u0645\u0627\u0633\u0645\u0639\u062A\u0634 \u062D\u0627\u062C\u0629 \u2014 \u062F\u0648\u0633 \u0627\u0644\u0645\u064A\u0643\u0631\u0648\u0641\u0648\u0646 \u0648\u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A.";
        }
      });
    })();
    const say = (text, o = {}) => tts ? tts.speak(text, Object.assign({ language: "en" }, o)).catch(() => {
    }) : Promise.resolve();
    let msgs = [], turns = [], heard = "", listening = false, busy = false, scen = null;
    async function ask() {
      const r = await sample.json(msgs, { cache: false });
      if (!r || !r.reply) throw new Error("empty");
      msgs.push({ role: "assistant", content: JSON.stringify(r) });
      return r;
    }
    async function aiTurn() {
      setBusy(true, "\u0628\u064A\u0641\u0643\u0651\u0631\u2026");
      try {
        const r = await ask();
        if (r.fix && turns.length) {
          bubble("fix", `<span class="en"><b>Better:</b> ${esc(r.fix)}</span>${r.tip_ar ? `<br>${esc(r.tip_ar)}` : ""}`);
          turns[turns.length - 1].fix = r.fix;
        }
        bubble("msg ai en", esc(r.reply));
        setBusy(true, "\u0628\u064A\u062A\u0643\u0644\u0645\u2026 (\u0627\u0636\u063A\u0637 \u0627\u0644\u0645\u064A\u0643\u0631\u0648\u0641\u0648\u0646 \u0639\u0634\u0627\u0646 \u062A\u0642\u0627\u0637\u0639\u0647)");
        $("#mic").disabled = false;
        await say(r.reply, { rate: $("#lvl").value === "A2" ? 0.85 : 1 });
      } catch (e) {
        bubble("fix", esc(errMsg(e)));
        setBusy(false, "");
        return;
      }
      setBusy(false, SET.handsFree ? "\u062F\u0648\u0631\u0643 \u2014 \u0627\u062A\u0643\u0644\u0645\u060C \u0648\u0647\u0648 \u0647\u064A\u0628\u0639\u062A \u0644\u0645\u0627 \u062A\u0633\u0643\u062A." : "\u062F\u0648\u0631\u0643 \u2014 \u062F\u0648\u0633 \u0627\u0644\u0645\u064A\u0643\u0631\u0648\u0641\u0648\u0646 \u0648\u0627\u062A\u0643\u0644\u0645.");
      if (SET.handsFree && scen && !listening) {
        heard = "";
        dict.start().catch(() => {
        });
      }
    }
    $("#start").onclick = async () => {
      var _a, _b;
      if (tts) (_b = (_a = tts).stop) == null ? void 0 : _b.call(_a);
      scen = SC.find((s) => s[0] === $("#scen").value);
      msgs = [{ role: "user", content: sys(scen, $("#lvl").value) + '\n\nStart the conversation now with your first line. fix and tip_ar must be "".' }];
      turns = [];
      $("#chat").innerHTML = "";
      $("#report").innerHTML = "";
      $("#end").disabled = false;
      $("#start").textContent = "\u0627\u0628\u062F\u0623 \u0645\u0646 \u062C\u062F\u064A\u062F";
      await aiTurn();
    };
    async function sendMine(text) {
      text = text.trim();
      if (!text) {
        setBusy(false, "\u0645\u0627\u0633\u0645\u0639\u062A\u0634 \u062D\u0627\u062C\u0629 \u2014 \u062C\u0631\u0651\u0628 \u062A\u0627\u0646\u064A \u0648\u0642\u0631\u0651\u0628 \u0627\u0644\u0645\u0648\u0628\u0627\u064A\u0644.");
        return;
      }
      bubble("msg me en", esc(text));
      turns.push({ said: text });
      msgs.push({ role: "user", content: text });
      await aiTurn();
    }
    $("#mic").onclick = () => {
      var _a, _b;
      if (!dict || !scen) return;
      if (tts) (_b = (_a = tts).stop) == null ? void 0 : _b.call(_a);
      if (listening) {
        $("#st").textContent = "\u062A\u0645\u0627\u0645\u2026";
        dict.stop().then(() => {
          const t = heard;
          heard = "";
          $("#partial").textContent = "";
          sendMine(t);
        }).catch(() => {
        });
        return;
      }
      if (busy && $("#mic").disabled) return;
      heard = "";
      $("#partial").textContent = "";
      dict.start().catch((e) => {
        if (e && e.code === "not_granted") {
          $("#typed").classList.add("on");
          $("#st").textContent = "\u0627\u0644\u0645\u064A\u0643\u0631\u0648\u0641\u0648\u0646 \u0645\u0642\u0641\u0648\u0644 \u2014 \u0627\u0633\u0645\u062D \u0644\u0644\u062A\u0637\u0628\u064A\u0642 \u0645\u0646 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0623\u0648 \u0627\u0643\u062A\u0628 \u0631\u062F\u0643.";
        } else {
          $("#st").textContent = "\u0627\u0644\u062A\u0639\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0635\u0648\u062A \u0645\u0634 \u0634\u063A\u0627\u0644 \u2014 \u0627\u062A\u0623\u0643\u062F \u0625\u0646 Google app \u0645\u062A\u0633\u0637\u0628.";
          $("#typed").classList.add("on");
        }
      });
      $("#st").textContent = "\u0628\u0633\u0645\u0639\u0643\u2026 \u062F\u0648\u0633 \u062A\u0627\u0646\u064A \u0644\u0645\u0627 \u062A\u062E\u0644\u0651\u0635.";
    };
    $("#tsend").onclick = () => {
      if (!scen || busy) return;
      const v = $("#tin").value;
      $("#tin").value = "";
      sendMine(v);
    };
    $("#tin").onkeydown = (e) => {
      if (e.key === "Enter") $("#tsend").click();
    };
    $("#end").onclick = async () => {
      var _a, _b;
      if (listening) await dict.stop().catch(() => {
      });
      (_b = (_a = tts) == null ? void 0 : _a.stop) == null ? void 0 : _b.call(_a);
      if (turns.length < 4) {
        $("#st").textContent = `\u0627\u062A\u0643\u0644\u0645 ${4 - turns.length} \u0645\u0631\u0627\u062A \u0643\u0645\u0627\u0646 \u0639\u0634\u0627\u0646 \u0627\u0644\u062A\u0642\u064A\u064A\u0645 \u064A\u0628\u0642\u0649 \u062D\u0642\u064A\u0642\u064A.`;
        return;
      }
      setBusy(true, "\u0628\u064A\u0642\u064A\u0651\u0645 \u0627\u0644\u0645\u062D\u0627\u062F\u062B\u0629\u2026");
      $("#end").disabled = true;
      const log = msgs.slice(1).map((m) => m.role === "user" ? "AMADO: " + m.content : "PARTNER: " + (() => {
        try {
          return JSON.parse(m.content).reply;
        } catch (e) {
          return m.content;
        }
      })()).join("\n");
      try {
        const r = await sample.json(`You are a strict, honest examiner of SPOKEN English (CEFR). Evaluate only AMADO's lines in this transcript (from speech recognition: ignore punctuation/capitals). Scenario: ${scen[2]}
Be calibrated: 85+ overall ONLY for genuinely fluent, natural, professional-level speech (C1+). Short, simple or hesitant answers cannot score high even if correct. Do not flatter.
Transcript:
${log}
Return ONLY JSON: {"fluency":0-100,"grammar":0-100,"vocabulary":0-100,"confidence":0-100,"overall":0-100,"cefr":"A1|A2|B1|B2|C1|C2","summary_ar":"2 sentences in Egyptian Arabic, honest","mistakes":[{"said":"","better":"","why_ar":""}],"phrases":[{"en":"useful natural phrase for this situation","ar":"\u0645\u0639\u0646\u0627\u0647\u0627"}],"next_ar":"one concrete thing to practise next, Egyptian Arabic"} with up to 4 mistakes and 4-6 phrases.`, { modelTier: "complex" });
        const s = { d: today(), scen: scen[0], turns: turns.length, lvl: $("#lvl").value, flu: +r.fluency || 0, gram: +r.grammar || 0, voc: +r.vocabulary || 0, conf: +r.confidence || 0, overall: +r.overall || 0, cefr: r.cefr || "" };
        P.sessions.push(s);
        (r.phrases || []).forEach((p) => {
          if (p.en && !P.phrases.some((x) => x.en.toLowerCase() === p.en.toLowerCase())) P.phrases.push({ en: p.en, ar: p.ar || "", box: 0, due: today() });
        });
        $("#report").innerHTML = `<div class="card"><h3>\u062A\u0642\u064A\u064A\u0645 \u0627\u0644\u062C\u0644\u0633\u0629</h3><div class="big">${s.overall}</div><p class="en" style="margin:0">CEFR ${esc(s.cefr)}</p>
    <div class="bars">${[["\u0627\u0644\u0637\u0644\u0627\u0642\u0629", s.flu], ["\u0627\u0644\u0642\u0648\u0627\u0639\u062F", s.gram], ["\u0627\u0644\u0643\u0644\u0645\u0627\u062A", s.voc], ["\u0627\u0644\u062B\u0642\u0629", s.conf]].map(([n, v]) => `<div><span>${n}</span><span class="bar"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></span><span class="num">${v}</span></div>`).join("")}</div>
    <p>${esc(r.summary_ar)}</p>${(r.mistakes || []).length ? `<h3>\u0623\u062E\u0637\u0627\u0621 \u062A\u0635\u0644\u0651\u062D\u0647\u0627</h3>${r.mistakes.map((m) => `<div class="line"><div class="en" style="text-decoration:line-through;color:var(--mute)">${esc(m.said)}</div><div class="en"><b>${esc(m.better)}</b></div><small>${esc(m.why_ar)}</small></div>`).join("")}` : ""}
    <p><b>\u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u062C\u0627\u064A\u0629:</b> ${esc(r.next_ar)}</p><p style="color:var(--mute);font-size:14px">\u0627\u062A\u0636\u0627\u0641\u062A ${(r.phrases || []).length} \u062C\u0645\u0644 \u062C\u062F\u064A\u062F\u0629 \u0644\u0642\u0633\u0645 \xAB\u062C\u0645\u0644\u064A\xBB.</p></div>`;
        await milestone();
        await save();
      } catch (e) {
        $("#report").innerHTML = '<div class="card">' + esc(errMsg(e)) + "</div>";
        $("#end").disabled = false;
      }
      setBusy(false, "\u062E\u0644\u0635\u062A \u0627\u0644\u062C\u0644\u0633\u0629. \u0627\u0628\u062F\u0623 \u0645\u0648\u0642\u0641 \u062C\u062F\u064A\u062F \u0648\u0642\u062A \u0645\u0627 \u062A\u062D\u0628.");
      scen = null;
      $("#mic").disabled = true;
    };
    async function milestone() {
      if (!P.graduated && gradCheck()) {
        P.graduated = true;
        P.stage = 4;
        await save();
        showGrad(true);
        return;
      }
      const st = stageOf(avg3());
      if (st > P.stage && st < 4) {
        P.stage = st;
        const m = [, "Amado, I can hear real progress. Your answers are getting longer and clearer. Keep going.", "Amado, you sound confident now. You can hold a real conversation. Next step: make it natural and fast.", "Amado, this is strong English. You handle real situations well. You're very close to the top."][st];
        $("#report").insertAdjacentHTML("afterbegin", `<div class="grad"><p>\u0637\u0644\u0639\u062A \u0645\u0633\u062A\u0648\u0649 \u062C\u062F\u064A\u062F</p><h2>${STAGES[st]}</h2><p class="en">${esc(m)}</p></div>`);
        await say(m);
      }
    }
    const gradMsg = () => `Amado. I have listened to you for ${P.sessions.length} conversations. In meetings, at the airport, with strangers, you speak clearly, naturally and with confidence. I mean this honestly: you are excellent now. Your English is no longer a problem. Go and use it.`;
    let shadow = false, loop = false, stopL = false;
    $("#lshadow").onclick = (e) => {
      shadow = !shadow;
      e.target.textContent = "\u0648\u0636\u0639 \u0627\u0644\u062A\u0642\u0644\u064A\u062F: " + (shadow ? "\u0634\u063A\u0651\u0627\u0644" : "\u0645\u0642\u0641\u0648\u0644");
    };
    $("#lloop").onclick = (e) => {
      loop = !loop;
      e.target.textContent = "\u062A\u0634\u063A\u064A\u0644 \u0645\u062A\u0648\u0627\u0635\u0644: " + (loop ? "\u0634\u063A\u0651\u0627\u0644" : "\u0645\u0642\u0641\u0648\u0644");
    };
    $("#lstop").onclick = () => {
      var _a, _b;
      stopL = true;
      (_b = (_a = tts) == null ? void 0 : _a.stop) == null ? void 0 : _b.call(_a);
      $("#lst").textContent = "\u0648\u0642\u0641.";
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    $("#lplay").onclick = async () => {
      var _a, _b;
      stopL = false;
      (_b = (_a = tts) == null ? void 0 : _a.stop) == null ? void 0 : _b.call(_a);
      do {
        await playDialogue();
      } while (loop && !stopL);
    };
    async function playDialogue() {
      var _a;
      const s = SC.find((x) => x[0] === $("#lscen").value);
      $("#lst").textContent = "\u0628\u064A\u062C\u0647\u0651\u0632 \u062D\u0648\u0627\u0631 \u062C\u062F\u064A\u062F\u2026";
      let d;
      try {
        d = await sample.json(`Write a natural spoken English dialogue (10-14 short lines) between A and B for an Egyptian IT manager learning to speak. Situation: ${s[2]} (Amado is one of the speakers). Use common real-life phrases, contractions and fillers natives use. Return ONLY JSON {"title":"","lines":[{"who":"A","text":""}],"phrases":[{"en":"","ar":"Egyptian Arabic meaning"}]} with 3 key phrases.`, { cache: false });
      } catch (e) {
        $("#lst").textContent = errMsg(e);
        return;
      }
      if (!d || !d.lines) return;
      $("#dlg").hidden = false;
      $("#dlg").innerHTML = `<h3 class="en">${esc(d.title)}</h3>` + d.lines.map((l, i) => `<div class="line en" id="l${i}"><span class="who">${esc(l.who)}:</span>${esc(l.text)}</div>`).join("") + `<h3>\u062C\u0645\u0644 \u0645\u0647\u0645\u0629</h3>` + (d.phrases || []).map((p) => `<div class="line"><span class="en"><b>${esc(p.en)}</b></span><br><small>${esc(p.ar)}</small></div>`).join("");
      (d.phrases || []).forEach((p) => {
        if (p.en && !P.phrases.some((x) => x.en.toLowerCase() === p.en.toLowerCase())) P.phrases.push({ en: p.en, ar: p.ar || "", box: 0, due: today() });
      });
      save();
      const rate = +$("#lrate").value;
      $("#lst").textContent = shadow ? "\u0627\u0633\u0645\u0639 \u0627\u0644\u062C\u0645\u0644\u0629\u060C \u0648\u0628\u0639\u062F\u0647\u0627 \u0639\u064A\u062F\u0647\u0627 \u0628\u0635\u0648\u062A \u0639\u0627\u0644\u064A \u0641\u064A \u0627\u0644\u0633\u0643\u062A\u0629." : "\u0627\u0633\u0645\u0639\u2026";
      for (let i = 0; i < d.lines.length && !stopL; i++) {
        const l = d.lines[i];
        document.querySelectorAll(".line.now").forEach((x) => x.classList.remove("now"));
        (_a = $("#l" + i)) == null ? void 0 : _a.classList.add("now");
        await say(l.text, { voice: l.who === "A" ? "buttery" : "glassy", rate });
        if (shadow && !stopL) await wait(1200 + l.text.split(" ").length * 450);
      }
      if (!stopL) $("#lst").textContent = "\u062E\u0644\u0635 \u0627\u0644\u062D\u0648\u0627\u0631.";
    }
    const GAP = [1, 2, 4, 8, 16, 32];
    $("#wlist").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const i = +(b.dataset.s ?? b.dataset.k ?? b.dataset.a);
      const p = P.phrases[i];
      if (!p) return;
      if (b.dataset.s != null) {
        say(p.en, { rate: 0.9 });
        return;
      }
      if (b.dataset.k != null) {
        p.box = Math.min(p.box + 1, GAP.length - 1);
        p.due = addDays(GAP[p.box]);
      } else {
        p.box = 0;
        p.due = today();
      }
      save();
      renderWords();
    };
    $("#wplay").onclick = async () => {
      const due = P.phrases.filter((p) => p.due <= today()).slice(0, 15);
      if (!due.length || !tts) return;
      await tts.speak(due.map((p) => ({ text: p.en + ".", language: "en" }))).catch(() => {
      });
    };
  }
})();
/*! Bundled license information:

@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
