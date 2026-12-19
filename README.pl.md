**Język / Language:** [English](README.md) | **Polski** · [GitHub](https://github.com/AbsurdianVibe/maximize-ai-panel) · [Zgłoś błąd](https://github.com/AbsurdianVibe/maximize-ai-panel/issues)

# Maximize AI Panel

Rozszerzenie dla edytorów opartych na VS Code (Antigravity IDE, Cursor, Windsurf, Visual Studio Code) dodające konfigurowalny przycisk na pasku stanu (Status Bar) do maksymalizacji i przywracania prawego panelu (`workbench.action.toggleMaximizedAuxiliaryBar`).

![Przycisk Maximize AI Panel na pasku stanu oraz dynamiczny tooltip ze skrótem](assets/preview.png)

## Wymagania

- Silnik `vscode` w wersji `^1.102.0` lub nowszej (z obsługą komendy `workbench.action.toggleMaximizedAuxiliaryBar`).

## Działanie

- Kliknięcie przycisku na pasku stanu maksymalizuje prawy panel (Secondary Side Bar) lub przywraca poprzedni układ okna.
- Tooltip przycisku odczytuje na żywo aktywny skrót klawiszowy z pliku `keybindings.json` użytkownika (z obsługą formatowania dla Windows/Linux oraz `Option` na macOS) i prezentuje go w formacie `<etykieta> (<skrót>)`.
- Tooltip zawiera również bezpośrednie klikalne linki `Settings` (otwierający ustawienia przefiltrowane do `maximizeAiPanel`) oraz `Shortcut` (otwierający edytor skrótów klawiszowych przefiltrowany do `workbench.action.toggleMaximizedAuxiliaryBar`).

## Ustawienia (`Settings`)

Zmiany konfiguracji działają na żywo (bez konieczności przeładowania okna):

- `maximizeAiPanel.alignment`: strona paska stanu (`"right"` lub `"left"`, domyślnie `"right"`).
- `maximizeAiPanel.priority`: priorytet położenia na pasku stanu (domyślnie `-100`). Wyższa wartość przesuwa przycisk bardziej w lewo w grupie prawej (np. `100.025` dla pozycji między `Tab Settings` a `Antigravity`).
- `maximizeAiPanel.icon`: ikona lub tekst przycisku w składni Codicon (domyślnie `"$(sparkle)"`).
- `maximizeAiPanel.tooltipLabel`: bazowy tekst tooltipa wyświetlany przed skrótem w nawiasie (domyślnie `"Maximize AI Panel"`).

## Instalacja

Zainstaluj bezpośrednio z widoku **Extensions** (`Ctrl+Shift+X`) w VS Code (Visual Studio Marketplace) lub Antigravity IDE / Cursor / Windsurf (Open VSX Registry), wyszukując **`Maximize AI Panel`** (`absurdianvibe.maximize-ai-panel`), albo przez Quick Open (`Ctrl+P`):

```text
ext install absurdianvibe.maximize-ai-panel
```

## Budowanie i instalacja lokalna (`.vsix`)

Wymagane: zainstalowane środowisko Node.js (zapewniające `npx`).

1. W katalogu projektu wygeneruj paczkę `maximize-ai-panel-<wersja>.vsix`:

```powershell
npx --yes @vscode/vsce package --no-dependencies
```

2. Zainstaluj wygenerowany plik lokalnie z linii poleceń (Antigravity IDE lub VS Code):

```powershell
antigravity-ide --install-extension maximize-ai-panel-0.2.2.vsix --force
# lub dla VS Code:
code --install-extension maximize-ai-panel-0.2.2.vsix --force
```

   Alternatywnie zainstaluj przez interfejs IDE: `Extensions` → menu `...` → `Install from VSIX...`.

3. Po instalacji lub aktualizacji wykonaj `Developer: Reload Window` (`Ctrl+Shift+P`), aby aktywować nową wersję w otwartym oknie.
