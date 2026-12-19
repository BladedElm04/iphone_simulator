export interface X86SimResult {
  ok: boolean;
  url?: string;
  version?: string;
  error?: string;
}

export interface X86SimBridge {
  openHub(): Promise<X86SimResult>;
}

declare global {
  interface Window {
    desktopRuntime?: {
      isElectron: boolean;
      webkit?: unknown;
      x86sim?: X86SimBridge;
    };
  }
}

/** Returns the x86Sim bridge exposed by Electron, when available. */
export function getX86SimBridge(): X86SimBridge | undefined {
  return window.desktopRuntime?.x86sim;
}
