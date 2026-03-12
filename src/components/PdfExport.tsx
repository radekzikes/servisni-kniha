import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Download, Loader2, Car, FileText, Fuel, File } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { supabase } from '../lib/supabase';
import t from '../i18n/cs';
import { formatDate, formatPrice, formatMileage, formatNumber, todayDateString } from '../lib/utils';
import type { Car as CarType, ServiceRecord, FuelRecord, CarDocument, LayoutContext } from '../types';

/**
 * Transliterate Czech diacritics for PDF output.
 * jsPDF's built-in helvetica font does not support Czech characters (háčky, čárky).
 * This function replaces accented characters with their ASCII equivalents so the PDF is readable.
 *
 * TODO: For production, embed a Unicode font (e.g. DejaVu Sans or Roboto) via jsPDF's
 * addFont() method to render proper Czech diacritics natively.
 */
function transliterate(text: string): string {
  const map: Record<string, string> = {
    'ě': 'e', 'š': 's', 'č': 'c', 'ř': 'r', 'ž': 'z', 'ý': 'y',
    'á': 'a', 'í': 'i', 'é': 'e', 'ú': 'u', 'ů': 'u', 'ň': 'n',
    'ď': 'd', 'ť': 't', 'ó': 'o',
    'Ě': 'E', 'Š': 'S', 'Č': 'C', 'Ř': 'R', 'Ž': 'Z', 'Ý': 'Y',
    'Á': 'A', 'Í': 'I', 'É': 'E', 'Ú': 'U', 'Ů': 'U', 'Ň': 'N',
    'Ď': 'D', 'Ť': 'T', 'Ó': 'O',
  };
  return text.replace(/[ěščřžýáíéúůňďťóĚŠČŘŽÝÁÍÉÚŮŇĎŤÓ]/g, (ch) => map[ch] || ch);
}

/** Transliterate all strings in a 2D array (for autoTable data) */
function transliterateRows(rows: string[][]): string[][] {
  return rows.map((row) => row.map(transliterate));
}

export default function PdfExport() {
  const { selectedCarId, selectedCar } = useOutletContext<LayoutContext>();
  const carId = selectedCar?.id || '';

  const [car, setCar] = useState<CarType | null>(null);
  const [serviceRecords, setServiceRecords] = useState<ServiceRecord[]>([]);
  const [fuelRecords, setFuelRecords] = useState<FuelRecord[]>([]);
  const [documents, setDocuments] = useState<CarDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  // Options
  const [hidePrices, setHidePrices] = useState(false);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [includeFuel, setIncludeFuel] = useState(true);
  const [includeDocs, setIncludeDocs] = useState(true);

  useEffect(() => {
    if (!carId) {
      setLoading(false);
      return;
    }

    async function fetchData() {
      setLoading(true);

      const [carRes, serviceRes, fuelRes, docRes] = await Promise.all([
        supabase.from('cars').select('*').eq('id', carId).single(),
        supabase
          .from('service_records')
          .select('*, category:service_categories(*)')
          .eq('car_id', carId)
          .order('record_date', { ascending: false }),
        supabase
          .from('fuel_records')
          .select('*')
          .eq('car_id', carId)
          .order('record_date', { ascending: false }),
        supabase
          .from('car_documents')
          .select('*')
          .eq('car_id', carId)
          .order('created_at', { ascending: false }),
      ]);

      if (carRes.data) setCar(carRes.data as CarType);
      if (serviceRes.data) setServiceRecords(serviceRes.data as ServiceRecord[]);
      if (fuelRes.data) setFuelRecords(fuelRes.data as FuelRecord[]);
      if (docRes.data) setDocuments(docRes.data as CarDocument[]);

      setLoading(false);
    }

    fetchData();
  }, [carId]);

  // Filter records by date range
  const filteredServiceRecords = serviceRecords.filter((r) => {
    if (dateFrom && r.record_date < dateFrom) return false;
    if (dateTo && r.record_date > dateTo) return false;
    return true;
  });

  const filteredFuelRecords = fuelRecords.filter((r) => {
    if (dateFrom && r.record_date < dateFrom) return false;
    if (dateTo && r.record_date > dateTo) return false;
    return true;
  });

  const generatePdf = async () => {
    if (!car) return;
    setGenerating(true);

    try {
      const doc = new jsPDF('p', 'mm', 'a4');
      let yPos = 20;

      // Header
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text(transliterate('Servisní Kniha'), 14, yPos);
      yPos += 10;

      doc.setFontSize(14);
      doc.text(transliterate(car.name), 14, yPos);
      yPos += 7;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const carInfo: string[] = [];
      if (car.license_plate) carInfo.push(`SPZ: ${car.license_plate}`);
      if (car.vin) carInfo.push(`VIN: ${car.vin}`);
      if (car.make) carInfo.push(transliterate(`${car.make} ${car.model || ''}`));
      if (car.year) carInfo.push(`Rok: ${car.year}`);

      if (carInfo.length > 0) {
        doc.text(carInfo.join('  |  '), 14, yPos);
        yPos += 10;
      }

      // Separator line
      doc.setDrawColor(200);
      doc.line(14, yPos, 196, yPos);
      yPos += 8;

      // Section 1: Service Records
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(transliterate('Servisní záznamy'), 14, yPos);
      yPos += 6;

      if (filteredServiceRecords.length > 0) {
        const serviceHeaders = hidePrices
          ? ['Datum', 'Km', 'Kategorie', 'Popis', 'Servis']
          : ['Datum', 'Km', 'Kategorie', 'Popis', 'Servis', 'Cena'];

        const serviceRows = filteredServiceRecords.map((r) => {
          const row = [
            formatDate(r.record_date),
            r.mileage ? formatMileage(r.mileage) : '-',
            transliterate(r.category?.name || '-'),
            transliterate(r.description || '-'),
            transliterate(r.garage_name || '-'),
          ];
          if (!hidePrices) {
            row.push(r.cost ? formatPrice(r.cost) : '-');
          }
          return row;
        });

        autoTable(doc, {
          startY: yPos,
          head: [serviceHeaders],
          body: serviceRows,
          styles: { fontSize: 8, cellPadding: 2 },
          headStyles: { fillColor: [59, 130, 246] },
          alternateRowStyles: { fillColor: [245, 247, 250] },
          margin: { left: 14, right: 14 },
        });

        yPos = (doc as any).lastAutoTable.finalY + 10;
      } else {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text(transliterate('Žádné servisní záznamy v zadaném období.'), 14, yPos);
        yPos += 10;
      }

      // Section 2: Fuel Records
      if (includeFuel) {
        // Check if we need a new page
        if (yPos > 240) {
          doc.addPage();
          yPos = 20;
        }

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text(transliterate('Záznamy o tankování'), 14, yPos);
        yPos += 6;

        if (filteredFuelRecords.length > 0) {
          const fuelHeaders = hidePrices
            ? ['Datum', 'Km', 'Litry', 'Stanice']
            : ['Datum', 'Km', 'Litry', 'Cena/l', 'Celkem', 'Stanice'];

          const fuelRows = filteredFuelRecords.map((r) => {
            const row = [
              formatDate(r.record_date),
              formatMileage(r.mileage),
              `${formatNumber(r.liters, 2)} l`,
            ];
            if (!hidePrices) {
              row.push(transliterate(`${formatNumber(r.price_per_liter, 2)} Kč`));
              row.push(formatPrice(r.total_cost));
            }
            row.push(transliterate(r.station_name || '-'));
            return row;
          });

          autoTable(doc, {
            startY: yPos,
            head: [fuelHeaders],
            body: fuelRows,
            styles: { fontSize: 8, cellPadding: 2 },
            headStyles: { fillColor: [34, 197, 94] },
            alternateRowStyles: { fillColor: [245, 247, 250] },
            margin: { left: 14, right: 14 },
          });

          yPos = (doc as any).lastAutoTable.finalY + 10;
        } else {
          doc.setFontSize(9);
          doc.setFont('helvetica', 'normal');
          doc.text(transliterate('Žádné záznamy o tankování v zadaném období.'), 14, yPos);
          yPos += 10;
        }
      }

      // Section 3: Documents
      if (includeDocs) {
        if (yPos > 240) {
          doc.addPage();
          yPos = 20;
        }

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Dokumenty', 14, yPos);
        yPos += 6;

        if (documents.length > 0) {
          const docHeaders = [transliterate('Název'), 'Typ', 'Platnost od', 'Platnost do'];
          const docRows = documents.map((d) => [
            transliterate(d.name),
            d.doc_type.toUpperCase(),
            d.valid_from ? formatDate(d.valid_from) : '-',
            d.valid_until ? formatDate(d.valid_until) : '-',
          ]);

          autoTable(doc, {
            startY: yPos,
            head: [docHeaders],
            body: docRows,
            styles: { fontSize: 8, cellPadding: 2 },
            headStyles: { fillColor: [139, 92, 246] },
            alternateRowStyles: { fillColor: [245, 247, 250] },
            margin: { left: 14, right: 14 },
          });

          yPos = (doc as any).lastAutoTable.finalY + 10;
        } else {
          doc.setFontSize(9);
          doc.setFont('helvetica', 'normal');
          doc.text(transliterate('Žádné dokumenty.'), 14, yPos);
          yPos += 10;
        }
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(150);
        doc.text(
          transliterate(`Vygenerováno aplikací Servisní Kniha | ${formatDate(todayDateString())}`),
          14,
          285
        );
        doc.text(`Strana ${i} / ${pageCount}`, 180, 285);
        doc.setTextColor(0);
      }

      // Download
      const fileName = `servisni-kniha-${car.license_plate || car.name}-${todayDateString()}.pdf`;
      doc.save(fileName.replace(/\s+/g, '-').toLowerCase());
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Chyba při generování PDF');
    } finally {
      setGenerating(false);
    }
  };

  if (!selectedCar) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Car className="w-12 h-12 text-gray-300 mb-4" />
        <h2 className="text-lg font-semibold text-gray-600">Nejprve vyberte nebo přidejte auto</h2>
        <p className="text-sm text-gray-400 mt-1">Pro zobrazení záznamů vyberte auto v horním menu</p>
        <a href="/cars" className="mt-4 text-blue-600 hover:underline text-sm">Spravovat auta</a>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-gray-900">{t.export.title}</h1>

      {/* Options */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700">Nastavení exportu</h2>

        <button
          type="button"
          onClick={() => setHidePrices(!hidePrices)}
          className={`flex items-center gap-3 w-full px-3.5 py-3 rounded-xl border-2 transition-all select-none ${
            hidePrices
              ? 'bg-amber-50 border-amber-400 text-amber-800'
              : 'bg-gray-50 border-gray-200 text-gray-500'
          }`}
        >
          <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
            hidePrices ? 'bg-amber-500 border-amber-500' : 'border-gray-300'
          }`}>
            {hidePrices && <span className="text-white text-xs font-bold">✓</span>}
          </div>
          <span className="text-sm font-medium">{t.export.hidePrices}</span>
        </button>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Od
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Do
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setIncludeFuel(!includeFuel)}
            className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border-2 transition-all select-none ${
              includeFuel
                ? 'bg-green-50 border-green-400 text-green-800'
                : 'bg-gray-50 border-gray-200 text-gray-500'
            }`}
          >
            <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
              includeFuel ? 'bg-green-500 border-green-500' : 'border-gray-300'
            }`}>
              {includeFuel && <span className="text-white text-xs font-bold">✓</span>}
            </div>
            <span className="text-sm font-medium">Tankování</span>
          </button>

          <button
            type="button"
            onClick={() => setIncludeDocs(!includeDocs)}
            className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border-2 transition-all select-none ${
              includeDocs
                ? 'bg-blue-50 border-blue-400 text-blue-800'
                : 'bg-gray-50 border-gray-200 text-gray-500'
            }`}
          >
            <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
              includeDocs ? 'bg-blue-500 border-blue-500' : 'border-gray-300'
            }`}>
              {includeDocs && <span className="text-white text-xs font-bold">✓</span>}
            </div>
            <span className="text-sm font-medium">Dokumenty</span>
          </button>
        </div>
      </div>

      {/* Preview */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700">Náhled exportu</h2>

        {car && (
          <div className="bg-gray-50 rounded-lg p-3 text-sm">
            <div className="font-semibold text-gray-900">{car.name}</div>
            <div className="text-xs text-gray-500 mt-0.5">
              {[car.license_plate, car.vin, car.make && `${car.make} ${car.model || ''}`, car.year]
                .filter(Boolean)
                .join(' | ')}
            </div>
          </div>
        )}

        {/* Service records preview */}
        <div className="flex items-center gap-2 text-sm">
          <FileText className="w-4 h-4 text-blue-500" />
          <span className="text-gray-700">
            Servisní záznamy: <strong>{filteredServiceRecords.length}</strong>
          </span>
          {!hidePrices && filteredServiceRecords.length > 0 && (
            <span className="text-gray-400">
              ({formatPrice(filteredServiceRecords.reduce((sum, r) => sum + (r.cost || 0), 0))})
            </span>
          )}
        </div>

        {includeFuel && (
          <div className="flex items-center gap-2 text-sm">
            <Fuel className="w-4 h-4 text-green-500" />
            <span className="text-gray-700">
              Tankování: <strong>{filteredFuelRecords.length}</strong>
            </span>
            {!hidePrices && filteredFuelRecords.length > 0 && (
              <span className="text-gray-400">
                ({formatPrice(filteredFuelRecords.reduce((sum, r) => sum + r.total_cost, 0))})
              </span>
            )}
          </div>
        )}

        {includeDocs && (
          <div className="flex items-center gap-2 text-sm">
            <File className="w-4 h-4 text-purple-500" />
            <span className="text-gray-700">
              Dokumenty: <strong>{documents.length}</strong>
            </span>
          </div>
        )}

        {hidePrices && (
          <div className="text-xs text-orange-600 bg-orange-50 rounded-lg px-3 py-2">
            Ceny budou v PDF skryty
          </div>
        )}
      </div>

      {/* Generate button */}
      <button
        onClick={generatePdf}
        disabled={generating || !car}
        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white text-base font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {generating ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            {t.export.generating}
          </>
        ) : (
          <>
            <Download className="w-5 h-5" />
            Generovat PDF
          </>
        )}
      </button>
    </div>
  );
}
