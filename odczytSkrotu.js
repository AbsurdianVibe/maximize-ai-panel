/**
 * @fileoverview Moduł odczytu, parsowania JSONC i obserwacji zmian w pliku skrótów klawiszowych użytkownika.
 *
 * Przepływ danych: przyjmuje ścieżkę globalnego magazynu rozszerzenia lub bezpośrednią ścieżkę
 * pliku `keybindings.json`, oczyszcza zawartość z komentarzy JSONC i końcowych przecinków,
 * odtwarza aktywne powiązania dla wskazanej komendy (z normalizacją wielkości liter i białych znaków
 * przy odpinaniu `-command`) i formatuje ostatni aktywny skrót zgodnie z platformą (`darwin` vs inne).
 * Zależności: wyłącznie wbudowane moduły Node.js (`fs`, `path`), bez sprzężenia z API `vscode`.
 * Niezmienniki: błędy odczytu lub niepoprawna składnia nigdy nie rzucają wyjątków (zwracane jest `null`),
 * a obserwator pliku wywołuje callback z opóźnieniem debounce i udostępnia bezpieczne `dispose()`.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const NAZWA_PLIKU_SKROTOW = 'keybindings.json';
const WZORZEC_KOMENTARZY_JSONC = /"(?:\\.|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g;
const WZORZEC_PRZECINKOW_KONCOWYCH = /,\s*([}\]])/g;
const OPOZNIENIE_ODSWIEZENIA_MS = 150;
const PLATFORMA_MACOS = 'darwin';

const NAZWY_KLAWISZY_DOMYSLNE = Object.freeze({
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
  cmd: 'Cmd',
  meta: 'Cmd',
  win: 'Win',
  escape: 'Esc',
  esc: 'Esc',
  space: 'Space',
  enter: 'Enter',
  tab: 'Tab',
  backspace: 'Backspace',
  delete: 'Delete'
});

const NAZWY_KLAWISZY_MACOS = Object.freeze({
  ...NAZWY_KLAWISZY_DOMYSLNE,
  alt: 'Option'
});

/**
 * Zwraca mapę nazw klawiszy właściwą dla wskazanej platformy systemowej.
 * @param {string} platforma Identyfikator platformy Node.js (`process.platform`).
 * @returns {Readonly<Record<string, string>>} Słownik mapowania nazw klawiszy.
 */
function pobierzMapeKlawiszy(platforma) {
  return platforma === PLATFORMA_MACOS ? NAZWY_KLAWISZY_MACOS : NAZWY_KLAWISZY_DOMYSLNE;
}

/**
 * Normalizuje definicję skrótu na potrzeby porównywania bez wrażliwości na wielkość liter i nadmiarowe spacje.
 * @param {unknown} klucz Surowy ciąg skrótu.
 * @returns {string} Znormalizowany skrót albo pusty ciąg dla niepoprawnego typu.
 */
function normalizujKluczDoPorownania(klucz) {
  if (typeof klucz !== 'string') {
    return '';
  }

  return klucz.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Wyznacza ścieżkę pliku `keybindings.json` na podstawie ścieżki `globalStorageUri.fsPath`.
 * @param {string} sciezkaGlobalStorage Ścieżka katalogu globalStorage rozszerzenia.
 * @returns {string|null} Bezwzględna ścieżka do pliku skrótów lub `null` dla błędnego wejścia.
 */
function wyznaczSciezkePlikuSkrotow(sciezkaGlobalStorage) {
  if (typeof sciezkaGlobalStorage !== 'string' || !sciezkaGlobalStorage) {
    return null;
  }

  return path.resolve(sciezkaGlobalStorage, '..', '..', NAZWA_PLIKU_SKROTOW);
}

/**
 * Usuwa komentarze liniowe, blokowe (poza literałami tekstowymi) oraz końcowe przecinki z treści JSONC.
 * @param {string} tresc Surowa treść pliku JSONC.
 * @returns {string} Treść przygotowana dla `JSON.parse`.
 */
function usunKomentarzeJsonc(tresc) {
  const bezKomentarzy = tresc.replace(WZORZEC_KOMENTARZY_JSONC, (dopasowanie) => (
    dopasowanie.startsWith('"') ? dopasowanie : ''
  ));

  return bezKomentarzy.replace(WZORZEC_PRZECINKOW_KONCOWYCH, '$1');
}

/**
 * Formatuje pojedynczy klawisz lub modyfikator do czytelnej postaci (np. `alt` -> `Alt` / `Option`).
 * @param {string} klawisz Surowy token klawisza.
 * @param {Readonly<Record<string, string>>} [mapaKlawiszy] Słownik nazw specjalnych klawiszy.
 * @returns {string} Sformatowana nazwa klawisza.
 */
function formatujPojedynczyKlawisz(klawisz, mapaKlawiszy = NAZWY_KLAWISZY_DOMYSLNE) {
  const oczyszczony = klawisz.trim().toLowerCase();
  if (!oczyszczony) {
    return '';
  }

  if (mapaKlawiszy[oczyszczony]) {
    return mapaKlawiszy[oczyszczony];
  }

  return oczyszczony.charAt(0).toUpperCase() + oczyszczony.slice(1);
}

/**
 * Formatuje definicję skrótu lub akordu z `keybindings.json` do postaci wyświetlanej użytkownikowi.
 * @param {string} surowySkrot Skrót w notacji VS Code (np. `alt+d` lub `ctrl+k alt+d`).
 * @param {string} [platforma] Docelowa platforma systemowa (domyślnie `process.platform`).
 * @returns {string|null} Sformatowany skrót (np. `Alt+D`, `Option+D`) lub `null` dla pustego wejścia.
 */
function formatujSkrot(surowySkrot, platforma = process.platform) {
  if (typeof surowySkrot !== 'string' || !surowySkrot.trim()) {
    return null;
  }

  const mapaKlawiszy = pobierzMapeKlawiszy(platforma);
  const sformatowaneAkordy = surowySkrot
    .trim()
    .split(/\s+/)
    .map((akord) => akord.split('+').map((klawisz) => formatujPojedynczyKlawisz(klawisz, mapaKlawiszy)).filter(Boolean).join('+'))
    .filter(Boolean);

  return sformatowaneAkordy.length > 0 ? sformatowaneAkordy.join(' ') : null;
}

/**
 * Wyszukuje indeks ostatniego wpisu pasującego do znormalizowanego wzorca skrótu.
 * @param {string[]} aktywneSkroty Lista aktywnych skrótów.
 * @param {string} znormalizowanyWzorzec Znormalizowany ciąg porównawczy szukanego skrótu.
 * @returns {number} Indeks dopasowania lub `-1` przy braku trafienia.
 */
function znajdzOstatniIndeksSkrotu(aktywneSkroty, znormalizowanyWzorzec) {
  for (let indeks = aktywneSkroty.length - 1; indeks >= 0; indeks -= 1) {
    if (normalizujKluczDoPorownania(aktywneSkroty[indeks]) === znormalizowanyWzorzec) {
      return indeks;
    }
  }

  return -1;
}

/**
 * Usuwa wskazany skrót (lub wszystkie przypisania, gdy klucz nie został podany) z listy aktywnych skrótów.
 * @param {string[]} aktywneSkroty Lista aktywnych skrótów w kolejności deklaracji.
 * @param {unknown} klucz Klucz z wpisu odpinającego (`-command`).
 */
function usunSkrotZListy(aktywneSkroty, klucz) {
  const wzorzec = normalizujKluczDoPorownania(klucz);
  if (!wzorzec) {
    aktywneSkroty.length = 0;
    return;
  }

  const indeks = znajdzOstatniIndeksSkrotu(aktywneSkroty, wzorzec);
  if (indeks !== -1) {
    aktywneSkroty.splice(indeks, 1);
  }
}

/**
 * Aktualizuje listę aktywnych skrótów dla wskazanej komendy na podstawie pojedynczego wpisu z `keybindings.json`.
 * @param {string[]} aktywneSkroty Mutowana lokalnie lista aktywnych skrótów w ramach parsowania.
 * @param {unknown} wpis Pojedynczy obiekt z tablicy skrótów.
 * @param {string} idKomendy Identyfikator docelowej komendy.
 */
function zastosujWpisSkrotu(aktywneSkroty, wpis, idKomendy) {
  if (!wpis || typeof wpis !== 'object') {
    return;
  }

  if (wpis.command === `-${idKomendy}`) {
    usunSkrotZListy(aktywneSkroty, wpis.key);
    return;
  }

  if (wpis.command === idKomendy && typeof wpis.key === 'string' && wpis.key.trim()) {
    aktywneSkroty.push(wpis.key.trim());
  }
}

/**
 * Wyodrębnia i formatuje ostatni aktywny skrót dla zadanej komendy z tekstu JSONC.
 * @param {string} trescJsonc Zawartość pliku `keybindings.json`.
 * @param {string} idKomendy Identyfikator szukanej komendy.
 * @param {string} [platforma] Docelowa platforma systemowa (domyślnie `process.platform`).
 * @returns {string|null} Sformatowany skrót lub `null`, gdy brak aktywnego przypisania.
 */
function wyodrebnijSkrotZJsonc(trescJsonc, idKomendy, platforma = process.platform) {
  if (typeof trescJsonc !== 'string' || !trescJsonc.trim() || typeof idKomendy !== 'string' || !idKomendy) {
    return null;
  }

  let wpisy;
  try {
    wpisy = JSON.parse(usunKomentarzeJsonc(trescJsonc));
  } catch {
    return null;
  }

  if (!Array.isArray(wpisy)) {
    return null;
  }

  const aktywneSkroty = [];
  for (const wpis of wpisy) {
    zastosujWpisSkrotu(aktywneSkroty, wpis, idKomendy);
  }

  const ostatniSkrot = aktywneSkroty[aktywneSkroty.length - 1];
  return ostatniSkrot ? formatujSkrot(ostatniSkrot, platforma) : null;
}

/**
 * Odczytuje plik `keybindings.json` z dysku i zwraca aktywny skrót dla wskazanej komendy.
 * @param {string|null} sciezkaPliku Ścieżka pliku skrótów.
 * @param {string} idKomendy Identyfikator szukanej komendy.
 * @param {string} [platforma] Docelowa platforma systemowa (domyślnie `process.platform`).
 * @returns {string|null} Sformatowany skrót lub `null` przy braku pliku, błędzie odczytu albo braku skrótu.
 */
function odczytajSkrotZPliku(sciezkaPliku, idKomendy, platforma = process.platform) {
  if (!sciezkaPliku || !idKomendy) {
    return null;
  }

  try {
    const tresc = fs.readFileSync(sciezkaPliku, 'utf8');
    return wyodrebnijSkrotZJsonc(tresc, idKomendy, platforma);
  } catch {
    return null;
  }
}

/**
 * Buduje finalny tekst tooltipa przycisku z opcjonalnym skrótem klawiszowym w nawiasie.
 * @param {string} etykietaBazowa Główna etykieta akcji (np. `Maximize AI Panel`).
 * @param {string|null} sformatowanySkrot Sformatowany skrót lub `null`.
 * @returns {string} Gotowy tekst tooltipa.
 */
function zbudujTrescTooltipa(etykietaBazowa, sformatowanySkrot) {
  if (!sformatowanySkrot) {
    return etykietaBazowa;
  }

  return `${etykietaBazowa} (${sformatowanySkrot})`;
}

/**
 * Zakłada obserwator zmian na katalogu konfiguracji użytkownika, odporny na zapis atomowy w Windows.
 * @param {string|null} sciezkaPliku Ścieżka pliku `keybindings.json`.
 * @param {() => void} przyZmianie Callback wywoływany po wykryciu modyfikacji pliku z opóźnieniem debounce.
 * @returns {{ dispose: () => void }} Uchwyt zwalniający obserwator i aktywny timer.
 */
function obserwujZmianySkrotow(sciezkaPliku, przyZmianie) {
  if (!sciezkaPliku || typeof przyZmianie !== 'function') {
    return { dispose() {} };
  }

  const katalog = path.dirname(sciezkaPliku);
  const nazwaPliku = path.basename(sciezkaPliku);
  let uchwytTimer = null;

  const zaplanujOdswiezenie = () => {
    if (uchwytTimer) {
      clearTimeout(uchwytTimer);
    }

    uchwytTimer = setTimeout(() => {
      uchwytTimer = null;
      przyZmianie();
    }, OPOZNIENIE_ODSWIEZENIA_MS);
  };

  try {
    const obserwator = fs.watch(katalog, (_zdarzenie, zmienionyPlik) => {
      // Część edytorów nie przekazuje nazwy pliku przy zdarzeniu rename/change — wtedy odświeżamy profilaktycznie.
      if (!zmienionyPlik || zmienionyPlik === nazwaPliku) {
        zaplanujOdswiezenie();
      }
    });

    return {
      dispose() {
        if (uchwytTimer) {
          clearTimeout(uchwytTimer);
        }
        obserwator.close();
      }
    };
  } catch {
    return { dispose() {} };
  }
}

module.exports = {
  pobierzMapeKlawiszy,
  normalizujKluczDoPorownania,
  wyznaczSciezkePlikuSkrotow,
  usunKomentarzeJsonc,
  formatujPojedynczyKlawisz,
  formatujSkrot,
  znajdzOstatniIndeksSkrotu,
  usunSkrotZListy,
  zastosujWpisSkrotu,
  wyodrebnijSkrotZJsonc,
  odczytajSkrotZPliku,
  zbudujTrescTooltipa,
  obserwujZmianySkrotow
};
