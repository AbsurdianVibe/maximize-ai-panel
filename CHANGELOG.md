# Change Log

All notable changes to the **Maximize AI Panel** extension will be documented in this file.

## [0.2.0] - 2026-12-07

### Added
- Configurable Status Bar button (`maximizeAiPanel.alignment`, `maximizeAiPanel.priority`, `maximizeAiPanel.icon`, `maximizeAiPanel.tooltipLabel`) triggering `workbench.action.toggleMaximizedAuxiliaryBar`.
- Live reading and watching of `keybindings.json` (JSONC) to display the active keyboard shortcut in the button tooltip and accessibility label (including macOS `Option` formatting).
- Live Status Bar item recreation on configuration changes without requiring a window reload.
- Native localization (`package.nls.json` for English fallback and `package.nls.pl.json` for Polish).
- Extension icon, marketplace metadata (`repository`, `bugs`, `homepage`, `galleryBanner`), and bilingual documentation (`README.md`, `README.pl.md`).
