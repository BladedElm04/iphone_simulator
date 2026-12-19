# iPhone Simulator

An open-source, Windows-first desktop client for managing mobile web previews and real iOS testing environments.

> **Important:** This application does not implement an iOS emulator itself. On Windows, it can launch the separate upstream x86Sim runtime inside WSL 2, which runs Apple Simulator runtimes on Linux. This is not an unrestricted App Store environment: FairPlay-encrypted App Store downloads are not supported.

## Project status

**Early development — UI prototype and runtime foundation**

- iPhone-inspired device preview and desktop workspace
- Interactive home screen, app placeholders, Control Center, and lock-screen preview
- Safari screen backed by a real WebKit engine (Playwright) in the desktop app, with a clearly labelled Chromium fallback
- Provider-neutral runtime contracts and capability catalog
- Optional x86Sim WSL 2 launcher for the upstream Apple Simulator runtime
- Optional x86Sim runtime launcher; cloud and macOS integrations remain planned

The current device shell is a visual interface preview. It must not be treated as a running iOS device. In the Electron desktop app, the Safari screen uses an isolated Chromium webview so websites that block iframe embedding can load. This is not Apple's Safari or WebKit. When running the web-only Vite version in a normal browser, the preview falls back to an iframe and remains subject to iframe restrictions. The runtime catalog reports this distinction and describes the requirements and limitations of each planned execution provider.

## Runtime strategy

| Runtime | What it provides | Requirements |
|---|---|---|
| Local Web Preview | Responsive website preview | Windows, Linux, or macOS |
| x86Sim (WSL 2) | Apple Simulator runtimes on Linux, launched through the x86Sim hub | WSL 2, x86Sim AppImage, 8 GB RAM minimum; see [setup guide](docs/X86SIM_WSL.md) |
| Apple Simulator | Native iOS Simulator app testing | macOS and Xcode |
| Appetize | Hosted sessions for supported Simulator builds | Provider account and available quota |
| BrowserStack App Live | Hosted real iPhones, including supported IPA and App Store workflows | Provider account; ongoing use may require a paid plan |

A Simulator-built `.app` and a device `.ipa` are different artifacts. Neither runs directly on Windows or WSL; x86Sim can install compatible builds through its own simulator runtime, but FairPlay-encrypted App Store downloads remain unsupported.

## WebKit engine

In the Electron desktop app the Safari screen renders pages with Playwright WebKit at the selected iPhone's logical viewport, scale factor, and user agent, with touch, scroll, and keyboard input. This is the WebKit engine, not iOS Safari. See [WebKit Fidelity](docs/WEBKIT_FIDELITY.md) for what is and is not reproduced.

```bash
pnpm setup:webkit
pnpm exec playwright install-deps webkit   # WSL / Linux only
```

## Real iOS runtime on Windows

The Electron desktop client can start the x86Sim hub installed inside WSL 2 and open it in the Windows browser. x86Sim downloads simulator runtimes directly from Apple's public catalogue on the user's machine. It is a separate upstream project and is not bundled here. See [x86Sim on WSL 2](docs/X86SIM_WSL.md) for installation, memory, graphics, and licensing notes.

## Tech stack

- React, TypeScript, and Vite
- Electron for the desktop shell
- pnpm
- Playwright WebKit for the Safari engine

## Requirements

- Node.js 20+
- pnpm 9+

## Development

```bash
pnpm install
pnpm dev:web
```

Open [http://localhost:5174](http://localhost:5174).

Run the Electron shell:

```bash
pnpm dev:desktop
```

Build:

```bash
pnpm build:web
pnpm build:desktop
```

## Roadmap and architecture

- [Roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md)

## Principles

- English-only UI, documentation, identifiers, and code comments.
- TypeScript-first development.
- Keep privileged desktop capabilities isolated from web content.
- Never report a preview as a real iOS runtime.
- Keep provider-specific behavior behind shared runtime contracts.
- Prefer small, testable modules over a monolithic implementation.

## License

MIT — see [LICENSE](LICENSE).
