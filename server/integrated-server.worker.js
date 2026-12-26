/* Disaster Survival 3D — Integrated Server runtime.
 * This first migration slice owns server startup/session lifecycle.
 * World simulation remains on the legacy runtime until its THREE/DOM dependencies
 * are separated into serializable server state in the next migration pass.
 */
const SERVER_VERSION = "0.1.0";
let serverState = "STOPPED";
let sessionId = null;

function emit(type, data = {}) {
  self.postMessage({ source: "integrated-server", type, state: serverState, sessionId, ...data });
}

async function startServer() {
  if (serverState === "READY") {
    emit("READY", { version: SERVER_VERSION, reused: true });
    return;
  }
  if (serverState === "STARTING") return;

  serverState = "STARTING";
  sessionId = (self.crypto && self.crypto.randomUUID)
    ? self.crypto.randomUUID()
    : "session-" + Date.now().toString(36);

  emit("PROGRESS", { stage: "Starting Integrated Server", progress: 12, detail: "Creating isolated server runtime…" });
  await new Promise(resolve => setTimeout(resolve, 180));

  emit("PROGRESS", { stage: "Initializing Server Core", progress: 38, detail: "Preparing server lifecycle and session state…" });
  await new Promise(resolve => setTimeout(resolve, 180));

  emit("PROGRESS", { stage: "Loading World", progress: 68, detail: "Preparing the world hand-off…" });
  await new Promise(resolve => setTimeout(resolve, 180));

  emit("PROGRESS", { stage: "Joining World", progress: 90, detail: "Opening the local client connection…" });
  await new Promise(resolve => setTimeout(resolve, 120));

  serverState = "READY";
  emit("READY", {
    version: SERVER_VERSION,
    capabilities: ["isolated-runtime", "session-lifecycle", "client-server-message-channel"],
    simulation: "legacy-bridge-pending"
  });
}

self.onmessage = event => {
  const message = event.data || {};
  if (message.type === "START") {
    startServer().catch(error => {
      serverState = "FAILED";
      emit("ERROR", { message: error && error.message ? error.message : String(error) });
    });
  } else if (message.type === "STOP") {
    serverState = "STOPPED";
    sessionId = null;
    emit("STOPPED");
  }
};
