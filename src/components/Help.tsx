import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Search,
  ArrowLeft,
  Car,
  Wrench,
  Fuel,
  Bell,
  FileText,
  Download,
  Users,
  BookOpen,
  MessageCircleQuestion,
} from 'lucide-react';
import t from '../i18n/cs';
import { cn } from '../lib/utils';

interface HelpSection {
  id: string;
  icon: React.ElementType;
  title: string;
  content: string;
}

const helpSections: HelpSection[] = [
  {
    id: 'getting-started',
    icon: BookOpen,
    title: 'Začínáme',
    content: `Vítejte v aplikaci Servisní Kniha! Tato aplikace vám pomůže sledovat veškerou údržbu, tankování a důležité dokumenty vašeho vozidla.

Prvním krokem je přidání vašeho vozidla. Po přihlášení klikněte na "Přidat vozidlo" na stránce Vozidla. Zadejte základní údaje jako název, SPZ a aktuální stav kilometrů.

Po přidání vozidla můžete:
- Zaznamenávat servisní úkony a opravy
- Sledovat tankování a spotřebu paliva
- Ukládat důležité dokumenty (STK, pojištění, TP)
- Nastavit připomínky na pravidelnou údržbu
- Exportovat servisní historii do PDF

Na hlavní obrazovce (Přehled) uvidíte souhrn nákladů, spotřeby a nadcházejících připomínek pro vybrané vozidlo.`,
  },
  {
    id: 'adding-car',
    icon: Car,
    title: 'Přidání vozidla',
    content: `Nové vozidlo přidáte kliknutím na tlačítko "Přidat vozidlo" na stránce Vozidla nebo v menu.

Při přidávání vyplňte:
- Název vozidla (povinné) - např. "Můj Octavia" nebo "Firemní Fabia"
- SPZ - registrační značka
- VIN - identifikační číslo vozidla (17 znaků). Po zadání VIN se aplikace pokusí automaticky doplnit značku, model, rok výroby a typ motoru.
- Značka a model
- Rok výroby
- Typ paliva
- Barva
- Aktuální stav kilometrů

Vozidlo můžete sdílet s dalšími uživateli (např. rodinní příslušníci, mechanik). Každému sdílenému uživateli nastavíte roli:
- Vlastník - plný přístup včetně mazání
- Editor - může přidávat a upravovat záznamy
- Náhled - může pouze prohlížet

Pro sdílení přejděte do nastavení vozidla a použijte funkci "Sdílet vozidlo".`,
  },
  {
    id: 'service-records',
    icon: Wrench,
    title: 'Servisní záznamy',
    content: `Servisní záznamy slouží k evidenci veškeré údržby a oprav vašeho vozidla.

Pro přidání záznamu:
1. Vyberte vozidlo v horním přepínači
2. Přejděte na stránku Servis
3. Klikněte na tlačítko "+" nebo "Přidat záznam"
4. Vyplňte údaje:
   - Kategorie - typ servisního úkonu (výměna oleje, brzdy, pneumatiky, atd.)
   - Datum provedení
   - Stav kilometrů v době servisu
   - Cena v Kč
   - Popis provedené práce
   - Poznámky
   - Název servisu/dílny

Záznamy můžete filtrovat podle kategorie a časového období. Ve výchozím stavu se zobrazují od nejnovějších.

Každý záznam můžete kdykoliv upravit nebo smazat pomocí ikon tužky a koše.`,
  },
  {
    id: 'fuel-tracking',
    icon: Fuel,
    title: 'Sledování tankování',
    content: `Funkce tankování vám umožňuje sledovat spotřebu paliva a náklady na pohonné hmoty.

Při každém tankování zaznamenejte:
- Datum tankování
- Aktuální stav kilometrů
- Množství natankovaných litrů
- Cenu za litr (celková cena se dopočítá automaticky)
- Čerpací stanici (nedávno použité stanice se zobrazí jako rychlé volby)
- Zda jste tankovali plnou nádrž

Výpočet spotřeby:
Aplikace automaticky počítá průměrnou spotřebu v l/100km. Pro správný výpočet je důležité označovat tankování "plné nádrže". Spotřeba se počítá pouze mezi dvěma po sobě jdoucími plnými nádržemi.

Příklad: Natankujete plnou nádrž při 50 000 km. Další plnou nádrž tankujete při 50 500 km a natankujete 35 litrů. Spotřeba = (35 / 500) × 100 = 7,0 l/100km.

Na stránce tankování také najdete:
- Statistiky: průměrná spotřeba, celkové náklady, celkem litrů
- Graf spotřeby v čase
- Historii všech tankování`,
  },
  {
    id: 'reminders',
    icon: Bell,
    title: 'Upozornění a připomínky',
    content: `Připomínky vás upozorní na blížící se termíny údržby, platnosti dokumentů a další důležité události.

Typy připomínek:
- STK - technická kontrola (typicky každé 2 roky)
- Výměna oleje - podle intervalu km nebo času
- Pojištění - roční obnovení
- Dálniční známka - roční platnost
- Přezutí pneumatik - sezónní výměna
- Emise - měření emisí
- Vlastní - jakákoliv jiná připomínka

Každá připomínka může mít:
- Termín splnění (datum)
- Km splnění (stav kilometrů)
- Opakování za X měsíců (např. 24 pro STK)
- Opakování za X km (např. 15 000 pro olej)
- Upozornění X dní předem

Když připomínku označíte jako splněnou a má nastavené opakování, automaticky se vytvoří nová připomínka s posunutým termínem.

Připomínky se řadí podle urgence - prošlé jsou nahoře červeně, následují nejbližší termíny.`,
  },
  {
    id: 'documents',
    icon: FileText,
    title: 'Dokumenty',
    content: `Stránka dokumentů slouží k ukládání důležitých dokumentů spojených s vozidlem.

Typy dokumentů:
- STK - protokol o technické kontrole
- Pojištění - pojistná smlouva
- Technický průkaz - TP / velký technický průkaz
- Účtenka / Faktura - doklady o opravách a nákupech
- Ostatní - jakýkoliv jiný dokument

Pro každý dokument můžete:
1. Nahrát soubor - podporovány jsou obrázky (JPG, PNG) a PDF, max. 10 MB
2. Nebo vložit externí odkaz - URL na dokument uložený jinde (Google Drive, atd.)

Ke každému dokumentu nastavíte:
- Název dokumentu
- Typ
- Platnost od - do

Aplikace automaticky zobrazí upozornění:
- Červený štítek "Vypršelo" - dokument po platnosti
- Žlutý štítek "Brzy vyprší" - platnost končí do 30 dnů

Kliknutím na dokument se otevře náhled nebo stáhne soubor.`,
  },
  {
    id: 'pdf-export',
    icon: Download,
    title: 'Export do PDF',
    content: `Funkce exportu umožňuje vygenerovat přehledný PDF dokument se servisní historií vozidla.

Nastavení exportu:
- Skrýt ceny - užitečné při prodeji vozidla, kdy chcete ukázat historii údržby bez finančních údajů
- Časové období (od - do) - exportovat pouze záznamy v zadaném období
- Včetně tankování - volitelně zahrnout záznamy o tankování
- Včetně dokumentů - volitelně zahrnout seznam dokumentů

Vygenerované PDF obsahuje:
1. Hlavička s údaji o vozidle (název, SPZ, VIN, značka, model, rok)
2. Tabulka servisních záznamů (datum, km, kategorie, popis, servis, cena)
3. Tabulka tankování (pokud je zahrnuto)
4. Seznam dokumentů (pokud je zahrnut)
5. Patička s datem generování

PDF se automaticky stáhne po kliknutí na "Generovat PDF".`,
  },
  {
    id: 'sharing',
    icon: Users,
    title: 'Sdílení vozidla',
    content: `Vozidlo můžete sdílet s dalšími uživateli aplikace. To je užitečné například pro:
- Rodinné příslušníky, kteří používají stejné auto
- Mechanika nebo servis, který potřebuje vidět historii
- Firemní vozidla sdílená mezi zaměstnanci

Role uživatelů:
- Vlastník - plný přístup, může přidávat/odebírat uživatele, mazat vozidlo
- Editor - může přidávat, upravovat a mazat záznamy, ale nemůže spravovat uživatele nebo mazat vozidlo
- Náhled - může pouze prohlížet záznamy, nemůže nic měnit

Pro sdílení vozidla:
1. Přejděte na stránku Vozidla
2. Otevřete detail vozidla
3. V sekci sdílení zadejte e-mail nebo ID uživatele
4. Vyberte roli (Vlastník / Editor / Náhled)
5. Potvrďte přidání

Sdíleného uživatele můžete kdykoliv odebrat nebo změnit jeho roli.`,
  },
  {
    id: 'faq',
    icon: MessageCircleQuestion,
    title: 'Často kladené otázky',
    content: `Jak se počítá spotřeba paliva?
Spotřeba se počítá metodou "plná nádrž na plnou nádrž". Při každém tankování plné nádrže se vezme počet ujetých km od posledního plného tankování a vydělí se množstvím natankovaného paliva. Proto je důležité označovat, zda jste tankovali plnou nádrž.

Mohu mít více vozidel?
Ano, můžete přidávat libovolný počet vozidel a přepínat mezi nimi pomocí přepínače v horní liště.

Jak zálohovat data?
Všechna data jsou bezpečně uložena v cloudové databázi. Pro místní zálohu můžete exportovat servisní historii do PDF.

Jak sdílet vozidlo?
V detailu vozidla najdete sekci sdílení, kde můžete přidat další uživatele s různými rolemi (vlastník, editor, náhled).

Proč se mi nezobrazuje spotřeba?
Spotřeba se zobrazí až po zaznamenání alespoň dvou tankování s plnou nádrží. Ujistěte se, že máte zaškrtnutou volbu "Plná nádrž".

Jak smazat účet?
Pro smazání účtu kontaktujte administrátora aplikace.

Jaké formáty souborů mohu nahrát?
Pro dokumenty jsou podporovány obrázky (JPG, PNG, GIF) a PDF soubory do velikosti 10 MB.

Funguje aplikace offline?
Aplikace vyžaduje připojení k internetu. Bez připojení nelze načítat ani ukládat data.`,
  },
];

export default function Help() {
  const navigate = useNavigate();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set()
  );
  const [searchQuery, setSearchQuery] = useState('');

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const filteredSections = useMemo(() => {
    if (!searchQuery.trim()) return helpSections;
    const query = searchQuery.toLowerCase();
    return helpSections.filter(
      (s) =>
        s.title.toLowerCase().includes(query) ||
        s.content.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  // Auto-expand filtered sections
  const effectiveExpanded = useMemo(() => {
    if (searchQuery.trim()) {
      return new Set(filteredSections.map((s) => s.id));
    }
    return expandedSections;
  }, [searchQuery, filteredSections, expandedSections]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          aria-label="Zpět"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <HelpCircle className="w-6 h-6 text-blue-600" />
          {t.help.title}
        </h1>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Hledat v nápovědě..."
          className="w-full rounded-xl border border-gray-300 pl-10 pr-4 py-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {/* No results */}
      {filteredSections.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Search className="w-10 h-10 mx-auto mb-2 text-gray-300" />
          <p>Žádné výsledky pro "{searchQuery}"</p>
        </div>
      )}

      {/* Accordion Sections */}
      <div className="space-y-2">
        {filteredSections.map((section) => {
          const isExpanded = effectiveExpanded.has(section.id);
          const Icon = section.icon;

          return (
            <div
              key={section.id}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden"
            >
              {/* Section Header */}
              <button
                onClick={() => toggleSection(section.id)}
                className="flex items-center gap-3 w-full px-4 py-3.5 text-left hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600 shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="flex-1 text-sm font-semibold text-gray-900">
                  {section.title}
                </span>
                {isExpanded ? (
                  <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
                )}
              </button>

              {/* Section Content */}
              {isExpanded && (
                <div className="px-4 pb-4">
                  <div className="pl-11 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                    {searchQuery.trim()
                      ? highlightText(section.content, searchQuery)
                      : section.content}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Highlight matching text in content
 */
function highlightText(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;

  const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark key={i} className="bg-yellow-200 rounded px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
