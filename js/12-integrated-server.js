/* Client-side transport for the Integrated Server worker. */
(() => {
  let worker = null;
  let startPromise = null;
  let ready = false;

  const overlay = () => document.getElementById("integrated-server-screen");
  const title = () => document.getElementById("integrated-server-stage");
  const detail = () => document.getElementById("integrated-server-detail");
  const progress = () => document.getElementById("integrated-server-progress");
  const errorBox = () => document.getElementById("integrated-server-error");

  function showBoot() {
    const el = overlay();
    if (el) el.classList.remove("hidden");
    if (errorBox()) errorBox().classList.add("hidden");
    if (title()) title().textContent = "Starting Integrated Server";
    if (detail()) detail().textContent = "Creating isolated server runtime…";
    if (progress()) progress().style.width = "4%";
  }

  function hideBoot() {
    const el = overlay();
    if (el) el.classList.add("hidden");
  }

  function ensureWorker() {
    if (worker) return worker;
    if (!("Worker" in window)) throw new Error("This browser does not support Web Workers.");
    worker = new Worker("server/integrated-server.worker.js");
    return worker;
  }

  function start() {
    if (ready) return Promise.resolve();
    if (startPromise) return startPromise;

    showBoot();
    startPromise = new Promise((resolve, reject) => {
      let settled = false;
      let timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        startPromise = null;
        const message = "Integrated Server startup timed out. Please try again.";
        if (errorBox()) {
          errorBox().textContent = message;
          errorBox().classList.remove("hidden");
        }
        reject(new Error(message));
      }, 10000);

      try {
        const instance = ensureWorker();
        instance.onmessage = event => {
          const msg = event.data || {};
          if (msg.source !== "integrated-server") return;

          if (msg.type === "PROGRESS") {
            if (title()) title().textContent = msg.stage || "Starting Integrated Server";
            if (detail()) detail().textContent = msg.detail || "Please wait…";
            if (progress()) progress().style.width = Math.max(4, Math.min(100, msg.progress || 0)) + "%";
          } else if (msg.type === "READY" && !settled) {
            settled = true;
            clearTimeout(timeout);
            ready = true;
            if (progress()) progress().style.width = "100%";
            if (title()) title().textContent = "Joining World";
            if (detail()) detail().textContent = "Integrated Server is ready.";
            setTimeout(() => {
              hideBoot();
              startPromise = null;
              resolve(msg);
            }, 180);
          } else if (msg.type === "ERROR" && !settled) {
            settled = true;
            clearTimeout(timeout);
            startPromise = null;
            if (errorBox()) {
              errorBox().textContent = msg.message || "Integrated Server failed to start.";
              errorBox().classList.remove("hidden");
            }
            reject(new Error(msg.message || "Integrated Server failed to start."));
          }
        };
        instance.onerror = event => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          startPromise = null;
          const message = event.message || "Could not load Integrated Server worker.";
          if (errorBox()) {
            errorBox().textContent = message;
            errorBox().classList.remove("hidden");
          }
          reject(new Error(message));
        };
        instance.postMessage({ type: "START" });
      } catch (error) {
        clearTimeout(timeout);
        startPromise = null;
        if (errorBox()) {
          errorBox().textContent = error.message;
          errorBox().classList.remove("hidden");
        }
        reject(error);
      }
    });

    return startPromise;
  }

  window.IntegratedServer = Object.freeze({
    start,
    get ready() { return ready; },
    get state() { return ready ? "READY" : (worker ? "STARTING" : "STOPPED"); }
  });
})();
