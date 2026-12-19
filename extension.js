/**
 * @fileoverview Punkt wejścia rozszerzenia VS Code dodającego konfigurowalny przycisk maksymalizacji prawego panelu.
 *
 * Przepływ danych: podczas aktywacji odczytuje ustawienia z sekcji `maximizeAiPanel` (strona, priorytet,
 * ikona, etykieta tooltipa), tworzy element Status Bar podpięty pod `workbench.action.toggleMaximizedAuxiliaryBar`,
 * wyznacza ścieżkę `keybindings.json` i utrzymuje na żywo pozycję przycisku oraz zaufany tooltip `MarkdownString`
 * (etykieta ze skrótem oraz linki do ustawień i skrótu klawiszowego) przy zmianie skrótów lub ustawień bez przeładowania okna.
 * Zależności: API `vscode` oraz lokalny moduł `./odczytSkrotu`.
 * Niezmienniki: bieżący element paska stanu i subskrypcje są zawsze zwalniane przy przebudowie i dezaktywacji,
 * a linki `command:` w tooltipie zezwalają wyłącznie na otwarcie ustawień wtyczki oraz edytora skrótów klawiszowych.
 */

'use strict';

const vscode = require('vscode');
const {
  wyznaczSciezkePlikuSkrotow,
  odczytajSkrotZPliku,
  zbudujTrescTooltipa,
  obserwujZmianySkrotow
} = require('./odczytSkrotu');

const SEKCJA_KONFIGURACJI = 'maximizeAiPanel';
const NAZWA_ELEMENTU_PASKA_STANU = 'Maximize AI Panel';
const KOMENDA_MAKSYMALIZACJI = 'workbench.action.toggleMaximizedAuxiliaryBar';
const KOMENDA_OTWARCIA_USTAWIEN = 'workbench.action.openSettings';
const KOMENDA_OTWARCIA_SKROTOW = 'workbench.action.openGlobalKeybindings';
const DOMYSLNA_IKONA = '$(sparkle)';
const DOMYSLNA_ETYKIETA_TOOLTIPA = 'Maximize AI Panel';
const ETYKIETA_LINKU_USTAWIEN = '$(gear) Settings';
const ETYKIETA_LINKU_SKROTU = '$(keyboard) Shortcut';
const DOMYSLNY_PRIORYTET = -100;
const WYROWNANIE_LEWE = 'left';

/**
 * Odczytuje niepusty ciąg znaków z konfiguracji lub zwraca wartość domyślną.
 * @param {vscode.WorkspaceConfiguration} konfiguracja Obiekt konfiguracji sekcji.
 * @param {string} klucz Nazwa klucza ustawienia.
 * @param {string} wartoscDomyslna Wartość zapasowa dla pustego lub błędnego wpisu.
 * @returns {string} Zwalidowana wartość tekstowa.
 */
function odczytajNiepustyTekst(konfiguracja, klucz, wartoscDomyslna) {
  const wartosc = konfiguracja.get(klucz);
  if (typeof wartosc !== 'string' || !wartosc.trim()) {
    return wartoscDomyslna;
  }

  return wartosc.trim();
}

/**
 * Odczytuje i waliduje ustawienia przycisku z konfiguracji użytkownika/obszaru roboczego.
 * @returns {{ wyrownanie: vscode.StatusBarAlignment, priorytet: number, ikona: string, etykietaTooltipa: string }} Znormalizowana konfiguracja przycisku.
 */
function odczytajKonfiguracjePrzycisku() {
  const konf = vscode.workspace.getConfiguration(SEKCJA_KONFIGURACJI);
  const surowyPriorytet = konf.get('priority');
  const priorytet = typeof surowyPriorytet === 'number' && Number.isFinite(surowyPriorytet)
    ? surowyPriorytet
    : DOMYSLNY_PRIORYTET;

  return {
    wyrownanie: konf.get('alignment') === WYROWNANIE_LEWE
      ? vscode.StatusBarAlignment.Left
      : vscode.StatusBarAlignment.Right,
    priorytet,
    ikona: odczytajNiepustyTekst(konf, 'icon', DOMYSLNA_IKONA),
    etykietaTooltipa: odczytajNiepustyTekst(konf, 'tooltipLabel', DOMYSLNA_ETYKIETA_TOOLTIPA)
  };
}

/**
 * Buduje link Markdown wywołujący wskazaną komendę VS Code z argumentem tekstowym zakodowanym w URI.
 * @param {string} etykieta Widoczny tekst odnośnika (z opcjonalną ikoną Codicon).
 * @param {string} idKomendy Identyfikator docelowej komendy VS Code.
 * @param {string} argument Argument przekazywany do komendy (np. filtr wyszukiwania).
 * @returns {string} Sformatowany link Markdown `command:`.
 */
function utworzLinkKomendy(etykieta, idKomendy, argument) {
  const zakodowanyArgument = encodeURIComponent(JSON.stringify(argument));
  return `[${etykieta}](command:${idKomendy}?${zakodowanyArgument})`;
}

/**
 * Buduje zaufany tooltip Markdown zawierający bezpieczną etykietę akcji oraz linki do ustawień i konfiguracji skrótu.
 * @param {string} tresc Tekst etykiety z opcjonalnym skrótem klawiszowym.
 * @returns {vscode.MarkdownString} Obiekt tooltipa z włączoną obsługą ikon motywu oraz dozwolonych komend.
 */
function utworzMarkdownTooltipa(tresc) {
  const tooltip = new vscode.MarkdownString('', true);
  const linkUstawien = utworzLinkKomendy(ETYKIETA_LINKU_USTAWIEN, KOMENDA_OTWARCIA_USTAWIEN, SEKCJA_KONFIGURACJI);
  const linkSkrotu = utworzLinkKomendy(ETYKIETA_LINKU_SKROTU, KOMENDA_OTWARCIA_SKROTOW, KOMENDA_MAKSYMALIZACJI);

  tooltip.isTrusted = { enabledCommands: [KOMENDA_OTWARCIA_USTAWIEN, KOMENDA_OTWARCIA_SKROTOW] };
  tooltip.appendText(tresc);
  tooltip.appendMarkdown(`\n\n---\n\n${linkUstawien} · ${linkSkrotu}`);

  return tooltip;
}

/**
 * Aktualizuje tooltip oraz etykietę dostępności przycisku na podstawie aktualnego skrótu z dysku.
 * @param {vscode.StatusBarItem} elementPaska Instancja elementu na pasku stanu.
 * @param {string|null} sciezkaPlikuSkrotow Ścieżka do pliku `keybindings.json` użytkownika.
 * @param {string} etykietaTooltipa Bazowa etykieta wyświetlana przed skrótem.
 */
function aktualizujTooltip(elementPaska, sciezkaPlikuSkrotow, etykietaTooltipa) {
  const skrot = odczytajSkrotZPliku(sciezkaPlikuSkrotow, KOMENDA_MAKSYMALIZACJI);
  const tresc = zbudujTrescTooltipa(etykietaTooltipa, skrot);

  elementPaska.tooltip = utworzMarkdownTooltipa(tresc);
  elementPaska.accessibilityInformation = {
    label: tresc,
    role: 'button'
  };
}

/**
 * Tworzy i wyświetla nowy element na pasku stanu zgodnie z przekazaną konfiguracją.
 * @param {{ wyrownanie: vscode.StatusBarAlignment, priorytet: number, ikona: string, etykietaTooltipa: string }} konfiguracja Ustawienia przycisku.
 * @param {string|null} sciezkaPlikuSkrotow Ścieżka pliku `keybindings.json`.
 * @returns {vscode.StatusBarItem} Utworzony i wyświetlony element paska stanu.
 */
function utworzElementPaska(konfiguracja, sciezkaPlikuSkrotow) {
  // Przeciążenie 2-argumentowe bez stałego ID omija cache _existingItems w VS Code, umożliwiając zmianę pozycji na żywo.
  const elementPaska = vscode.window.createStatusBarItem(
    konfiguracja.wyrownanie,
    konfiguracja.priorytet
  );

  elementPaska.name = NAZWA_ELEMENTU_PASKA_STANU;
  elementPaska.text = konfiguracja.ikona;
  elementPaska.command = KOMENDA_MAKSYMALIZACJI;

  aktualizujTooltip(elementPaska, sciezkaPlikuSkrotow, konfiguracja.etykietaTooltipa);
  elementPaska.show();
  return elementPaska;
}

/**
 * Rejestruje przycisk na pasku stanu, obserwator zmian skrótów oraz nasłuchiwacz konfiguracji.
 * @param {vscode.ExtensionContext} kontekst Kontekst cyklu życia rozszerzenia przekazany przez hosta VS Code.
 */
function activate(kontekst) {
  const sciezkaPlikuSkrotow = wyznaczSciezkePlikuSkrotow(kontekst.globalStorageUri.fsPath);
  let konfiguracja = odczytajKonfiguracjePrzycisku();
  let elementPaska = utworzElementPaska(konfiguracja, sciezkaPlikuSkrotow);

  const obserwatorSkrotow = obserwujZmianySkrotow(sciezkaPlikuSkrotow, () => {
    aktualizujTooltip(elementPaska, sciezkaPlikuSkrotow, konfiguracja.etykietaTooltipa);
  });

  // Alignment i priority są niemutowalne po utworzeniu StatusBarItem — zmiana wymaga jego odtworzenia.
  const nasluchiwaczKonfiguracji = vscode.workspace.onDidChangeConfiguration((zdarzenie) => {
    if (!zdarzenie.affectsConfiguration(SEKCJA_KONFIGURACJI)) {
      return;
    }

    elementPaska.dispose();
    konfiguracja = odczytajKonfiguracjePrzycisku();
    elementPaska = utworzElementPaska(konfiguracja, sciezkaPlikuSkrotow);
  });

  kontekst.subscriptions.push(
    { dispose() { elementPaska.dispose(); } },
    obserwatorSkrotow,
    nasluchiwaczKonfiguracji
  );
}

/**
 * Zwalnia zasoby przy zamykaniu rozszerzenia (sprzątanie realizuje `kontekst.subscriptions`).
 */
function deactivate() {}

module.exports = {
  activate,
  deactivate
};
