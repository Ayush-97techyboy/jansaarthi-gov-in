import { spawn } from "node:child_process";
import net from "node:net";

function isPortInUse(port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => {
      resolve(false);
    });
  });
}

function findAvailablePort(startPort) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on("error", () => resolve(findAvailablePort(startPort + 1)));
    server.listen(startPort, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForPort(port, timeoutMs = 4000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isPortInUse(port)) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

async function main() {
  const preferredApiPort = Number(process.env.PORT || 3000);
  const portOccupied = await isPortInUse(preferredApiPort);
  const apiPort = portOccupied ? await findAvailablePort(preferredApiPort + 1) : preferredApiPort;

  const children = [];

  const apiProc = spawn(process.execPath, ["server.js"], {
    stdio: "inherit",
    env: { ...process.env, PORT: String(apiPort) }
  });
  children.push(apiProc);

  await waitForPort(apiPort);

  const viteBin = process.platform === "win32" ? "npx.cmd" : "npx";
  const viteProc = spawn(viteBin, ["vite", "--host", "0.0.0.0", "--port", "5173"], {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, VITE_API_TARGET: `http://127.0.0.1:${apiPort}` }
  });
  children.push(viteProc);

  const shutdown = (signal) => {
    for (const child of children) {
      if (!child.killed) {
        child.kill(signal || "SIGTERM");
      }
    }
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  viteProc.on("exit", (code) => {
    for (const child of children) {
      if (!child.killed) child.kill("SIGTERM");
    }
    process.exit(code ?? 0);
  });
}

main();
