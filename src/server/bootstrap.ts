import type { Server } from "socket.io";
import { prisma } from "../lib/prisma";
import { DEMO_SIMULATION_INTERVAL_SECONDS } from "../lib/demo-config";
import { setRealtimeServer } from "./realtime";
import { seedDatabase } from "./seed-service";
import { runBiometricSimulationCycle } from "./biometric-scheduler";

const globalRuntime = globalThis as typeof globalThis & {
  chronoxSimulationStarted?: boolean;
  chronoxSimulationTimer?: NodeJS.Timeout;
};

export async function bootstrapPlatform(io: Server) {
  setRealtimeServer(io);
  await seedDatabase(prisma);

  if (globalRuntime.chronoxSimulationStarted) {
    return;
  }

  globalRuntime.chronoxSimulationStarted = true;
  globalRuntime.chronoxSimulationTimer = setInterval(
    () => void runBiometricSimulationCycle(),
    DEMO_SIMULATION_INTERVAL_SECONDS * 1000,
  );
}
