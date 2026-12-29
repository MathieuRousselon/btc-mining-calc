import { promises as fs } from 'fs';
import path from 'path';

export interface MaintenanceState {
  enabled: boolean;
  message: string;
  updatedAt: string;
}

const MAINT_FILE = path.join(process.cwd(), 'data', 'maintenance.json');

export async function getMaintenanceState(): Promise<MaintenanceState> {
  const envEnabled = process.env.MAINTENANCE_MODE === 'true';
  const defaultMsg =
    process.env.MAINTENANCE_MESSAGE ||
    'Maintenance technique en cours : mise à jour de nos nœuds Stratum V2 et de nos flux réseau. Retour très rapide.';

  if (process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify') {
    return { enabled: process.env.NEXT_PUBLIC_MAINTENANCE === "true", message: defaultMsg, updatedAt: new Date().toISOString() };
  }

  try {
    const raw = await fs.readFile(MAINT_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as MaintenanceState;
    return {
      enabled: envEnabled || Boolean(parsed.enabled),
      message: parsed.message || defaultMsg,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return {
      enabled: envEnabled,
      message: defaultMsg,
      updatedAt: new Date().toISOString(),
    };
  }
}

export async function setMaintenanceState(
  enabled: boolean,
  message?: string
): Promise<MaintenanceState> {
  const current = await getMaintenanceState();
  const nextState: MaintenanceState = {
    enabled,
    message: message?.trim() || current.message,
    updatedAt: new Date().toISOString(),
  };

  try {
    await fs.mkdir(path.dirname(MAINT_FILE), { recursive: true });
    await fs.writeFile(MAINT_FILE, JSON.stringify(nextState, null, 2), 'utf-8');
  } catch {
    // Sur environnement lecture seule (ex. Vercel sans volume), l'état reste géré via env var
  }

  return nextState;
}
