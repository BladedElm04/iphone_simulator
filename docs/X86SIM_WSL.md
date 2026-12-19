# x86Sim on Windows through WSL 2

This project can launch the upstream x86Sim hub from the Electron desktop client. x86Sim is a separate runtime; this repository does not bundle Apple's simulator software or redistribute the x86Sim AppImage.

## Host requirements

- Windows 10/11 with WSL 2 and an x86-64 Ubuntu distribution.
- x86Sim's current Linux requirements: glibc 2.39+, Linux kernel 6.11+ recommended, SSE4.1/POPCNT/CX16, 8 GB RAM minimum (16 GB recommended), and about 45 GB free during the first runtime download.
- A working network connection for downloading the simulator runtime from Apple's public catalogue.

The Apple simulator runtime is downloaded by x86Sim on the user's machine. Review Apple's software terms before using it: Apple's SDK and Simulator license restricts use to Apple-branded computers. This integration does not change those terms.

## Install x86Sim inside WSL

Follow the official installation instructions and download the Linux x86_64 AppImage from the upstream project:

https://github.com/x86sim/x86sim

Make it executable and put a stable command on PATH. Example (adjust the downloaded filename if needed):

```bash
mkdir -p ~/.local/bin
chmod +x ~/Downloads/x86sim-*-x86_64.AppImage
ln -sf ~/Downloads/x86sim-*-x86_64.AppImage ~/.local/bin/x86sim

echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
x86sim aot setup check
```

If you prefer not to add it to PATH, set `X86SIM_BIN` to the absolute AppImage path before starting Electron:

```bash
export X86SIM_BIN="$HOME/Downloads/x86sim-current-x86_64.AppImage"
pnpm dev:desktop
```

## Launch from this application

Run the desktop client from WSL:

```bash
pnpm install
pnpm dev:desktop
```

Use **Launch Real iOS Runtime** in the right-hand Device Controls panel. The desktop process runs `x86sim serve --bg`, waits for the local hub at `http://127.0.0.1:7380`, then opens that address in the Windows browser. The x86Sim hub manages runtime downloads, device creation, boot, input, logs and app installation.

The first setup downloads several gigabytes (the upstream README currently describes an iOS runtime download of about 8 GB); allow time and disk space. The first boot and ARM64 translation can be slow on a low-memory laptop. Close other applications if WSL runs out of memory.

## WSL graphics note

x86Sim's WSL documentation says the default WSL Vulkan stack uses CPU rendering (lavapipe). GPU acceleration is possible with x86Sim's own Mesa/Dozen build and its documented environment variables; the presence of `/dev/dri` alone does not mean the runtime is using the Intel GPU. Start with the default CPU renderer first, then evaluate Dozen separately if the simulator boots reliably.

Official WSL instructions: https://github.com/x86sim/x86sim/blob/main/docs/USAGE.md

## Troubleshooting

- **x86Sim not found:** verify `command -v x86sim` or set `X86SIM_BIN`.
- **Hub does not open:** run `x86sim serve --bg` manually, then open `http://127.0.0.1:7380` in Windows.
- **Setup reports missing dependencies:** use the Setup page or follow the exact package instructions it reports.
- **Out of memory:** this laptop reports 7.7 GB physical RAM, below x86Sim's stated 8 GB minimum. WSL currently reports about 3.7 GiB total memory, so a device boot may be rejected or the system may swap heavily. Do not assign nearly all physical memory to WSL: Windows also needs RAM. Treat this machine as an experimental best-effort target.
- **App Store apps:** x86Sim cannot install App Store downloads encrypted with FairPlay. Use compatible development, ad-hoc or enterprise builds.

The hub is a separate upstream application. The iPhone-shaped React preview remains available in this project and is not silently represented as a booted iOS device.
