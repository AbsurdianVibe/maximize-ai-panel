**Language / Język:** **English** | [Polski](README.pl.md) · [GitHub](https://github.com/AbsurdianVibe/maximize-ai-panel) · [Issues](https://github.com/AbsurdianVibe/maximize-ai-panel/issues)

# Maximize AI Panel

An extension for VS Code-based editors (Antigravity IDE, Cursor, Windsurf, Visual Studio Code) that adds a configurable Status Bar button to maximize and restore the right panel (`workbench.action.toggleMaximizedAuxiliaryBar`).

![Maximize AI Panel Status Bar button and live shortcut tooltip](assets/preview.png)

## Requirements

- `vscode` engine version `^1.102.0` or newer (supporting the `workbench.action.toggleMaximizedAuxiliaryBar` command).

## How It Works

- Clicking the Status Bar button maximizes the right panel (Secondary Side Bar) or restores the previous window layout.
- The button tooltip dynamically reads the active keyboard shortcut from the user's `keybindings.json` file (with formatting support for Windows/Linux and `Option` on macOS) and displays it in the `<label> (<shortcut>)` format.
- The hover tooltip also includes direct clickable `Settings` (opening extension settings filtered to `maximizeAiPanel`) and `Shortcut` (opening Keyboard Shortcuts filtered to `workbench.action.toggleMaximizedAuxiliaryBar`) links.

## Settings

Configuration changes take effect live (no window reload required):

- `maximizeAiPanel.alignment`: Status Bar side (`"right"` or `"left"`, default `"right"`).
- `maximizeAiPanel.priority`: Status Bar position priority (default `-100`). A higher value moves the button further left within the right group (e.g., `100.025` for positioning between `Tab Settings` and `Antigravity`).
- `maximizeAiPanel.icon`: button icon or text in Codicon syntax (default `"$(sparkle)"`).
- `maximizeAiPanel.tooltipLabel`: base tooltip text displayed before the shortcut in parentheses (default `"Maximize AI Panel"`).

## Installation

Install directly from the **Extensions** view (`Ctrl+Shift+X`) in VS Code (Visual Studio Marketplace) or Antigravity IDE / Cursor / Windsurf (Open VSX Registry) by searching for **`Maximize AI Panel`** (`absurdianvibe.maximize-ai-panel`), or via Quick Open (`Ctrl+P`):

```text
ext install absurdianvibe.maximize-ai-panel
```

## Building and Local Installation (`.vsix`)

Required: Node.js installed (providing `npx`).

1. In the project directory, generate the `maximize-ai-panel-<version>.vsix` package:

```powershell
npx --yes @vscode/vsce package --no-dependencies
```

2. Install the generated file locally from the command line (Antigravity IDE or VS Code):

```powershell
antigravity-ide --install-extension maximize-ai-panel-0.2.2.vsix --force
# or for VS Code:
code --install-extension maximize-ai-panel-0.2.2.vsix --force
```

   Alternatively, install via the IDE UI: `Extensions` → `...` menu → `Install from VSIX...`.

3. After installation or update, run `Developer: Reload Window` (`Ctrl+Shift+P`) to activate the new version in the open window.
