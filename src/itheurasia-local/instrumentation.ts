export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.PILOT_DB_PATH) {
    const { startPilot } = await import("./lib/pilot-worker");
    startPilot();
  }
}
