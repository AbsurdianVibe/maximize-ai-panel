# Change Log

All notable changes to the **Maximize AI Panel** extension will be documented in this file.

## [0.2.2] - 2026-12-19

### Added
- Interactive `Settings` (`workbench.action.openSettings` filtered to `maximizeAiPanel`) and `Shortcut` (`workbench.action.openGlobalKeybindings` filtered to `workbench.action.toggleMaximizedAuxiliaryBar`) command links inside a trusted `MarkdownString` Status Bar tooltip (with theme icon support and Markdown-escaped action label).

## [0.2.1] - 2026-12-07

### Changed
- Added direct `GitHub` and `Issues` navigation links to the top bar of `README.md` and `README.pl.md` so repository and issue tracker links remain accessible directly inside IDE extension details views.
- Updated local VSIX installation command examples in documentation to `0.2.1`.

## [0.2.0] - 2026-12-07

### Added
- Configurable Status Bar button (`maximizeAiPanel.alignment`, `maximizeAiPanel.priority`, `maximizeAiPanel.icon`, `maximizeAiPanel.tooltipLabel`) triggering `workbench.action.toggleMaximizedAuxiliaryBar`.
- Live reading and watching of `keybindings.json` (JSONC) to display the active keyboard shortcut in the button tooltip and accessibility label (including macOS `Option` formatting).
- Live Status Bar item recreation on configuration changes without requiring a window reload.
- Native localization (`package.nls.json` for English fallback and `package.nls.pl.json` for Polish).
- Extension icon, marketplace metadata (`repository`, `bugs`, `homepage`, `galleryBanner`), and bilingual documentation (`README.md`, `README.pl.md`).
