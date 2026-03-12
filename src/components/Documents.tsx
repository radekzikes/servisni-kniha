import React, { useState, useRef } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  FileText,
  Plus,
  Loader2,
  Pencil,
  Trash2,
  Link as LinkIcon,
  File,
  Upload,
  X,
  Save,
  Car,
  AlertTriangle,
  Clock,
  ExternalLink,
  Download,
  ChevronDown,
} from 'lucide-react';
import { useDocuments, useCreateDocument, useUpdateDocument, useDeleteDocument } from '../hooks/useDocuments';
import { supabase } from '../lib/supabase';
import t from '../i18n/cs';
import { formatDate, daysUntil, cn } from '../lib/utils';
import type { CarDocument, LayoutContext } from '../types';

const DOC_TYPES: { value: CarDocument['doc_type']; label: string }[] = [
  { value: 'stk', label: t.doc.types.stk },
  { value: 'insurance', label: t.doc.types.insurance },
  { value: 'registration', label: t.doc.types.registration },
  { value: 'receipt', label: t.doc.types.receipt },
  { value: 'other', label: t.doc.types.other },
];

const DOC_TYPE_COLORS: Record<string, string> = {
  stk: '#22c55e',
  insurance: '#3b82f6',
  registration: '#8b5cf6',
  receipt: '#f59e0b',
  other: '#6b7280',
};

function getDocTypeLabel(docType: string): string {
  return DOC_TYPES.find((dt) => dt.value === docType)?.label || docType;
}

export default function Documents() {
  const { selectedCarId, selectedCar } = useOutletContext<LayoutContext>();
  const carId = selectedCar?.id || '';
  const { documents, loading, error, refetch } = useDocuments(carId);
  const createDocument = useCreateDocument();
  const updateDocument = useUpdateDocument();
  const deleteDocument = useDeleteDocument();

  const [showForm, setShowForm] = useState(false);
  const [editingDoc, setEditingDoc] = useState<CarDocument | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<CarDocument['doc_type']>('other');
  const [formSource, setFormSource] = useState<'file' | 'url'>('file');
  const [formFile, setFormFile] = useState<File | null>(null);
  const [formUrl, setFormUrl] = useState('');
  const [formValidFrom, setFormValidFrom] = useState('');
  const [formValidUntil, setFormValidUntil] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formSaving, setFormSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setFormName('');
    setFormType('other');
    setFormSource('file');
    setFormFile(null);
    setFormUrl('');
    setFormValidFrom('');
    setFormValidUntil('');
    setFormNotes('');
    setFormError(null);
    setEditingDoc(null);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (doc: CarDocument) => {
    setEditingDoc(doc);
    setFormName(doc.name);
    setFormType(doc.doc_type);
    setFormSource(doc.external_url ? 'url' : 'file');
    setFormUrl(doc.external_url || '');
    setFormValidFrom(doc.valid_from || '');
    setFormValidUntil(doc.valid_until || '');
    setFormNotes(doc.notes || '');
    setFormFile(null);
    setShowForm(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setFormError('Maximální velikost souboru je 10 MB');
        return;
      }
      setFormFile(file);
      setFormError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formName.trim()) {
      setFormError('Vyplňte název dokumentu');
      return;
    }

    setFormSaving(true);

    const data: Partial<CarDocument> = {
      car_id: carId,
      name: formName.trim(),
      doc_type: formType,
      external_url: formSource === 'url' ? formUrl || null : null,
      valid_from: formValidFrom || null,
      valid_until: formValidUntil || null,
      notes: formNotes || null,
    };

    try {
      if (editingDoc) {
        await updateDocument(editingDoc.id, data, formFile || undefined);
      } else {
        await createDocument(data, formFile || undefined);
      }
      setShowForm(false);
      resetForm();
      refetch();
    } catch (err: any) {
      setFormError(err.message || 'Chyba při ukládání dokumentu');
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async (doc: CarDocument) => {
    if (!confirm(`Opravdu chcete smazat dokument "${doc.name}"?`)) return;
    setDeleting(doc.id);
    try {
      await deleteDocument(doc.id, doc.file_path);
      refetch();
    } catch {
      alert('Chyba při mazání dokumentu');
    } finally {
      setDeleting(null);
    }
  };

  const handleOpenDocument = async (doc: CarDocument) => {
    if (doc.external_url) {
      window.open(doc.external_url, '_blank');
      return;
    }
    if (doc.file_path) {
      const { data } = await supabase.storage
        .from('car-files')
        .createSignedUrl(doc.file_path, 3600);

      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank');
      }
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

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">{t.doc.title}</h1>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
          {t.app.error}: {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && documents.length === 0 && (
        <div className="text-center py-12">
          <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-gray-500">Zatím žádné dokumenty</p>
          <button
            onClick={openAddForm}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t.doc.addDoc}
          </button>
        </div>
      )}

      {/* Documents List */}
      {!loading && documents.length > 0 && (
        <div className="space-y-3">
          {documents.map((doc) => {
            const color = DOC_TYPE_COLORS[doc.doc_type] || '#6b7280';
            const daysLeft = doc.valid_until ? daysUntil(doc.valid_until) : null;
            const isExpired = daysLeft !== null && daysLeft < 0;
            const isExpiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 30;
            const isExpanded = expandedId === doc.id;

            return (
              <div key={doc.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : doc.id)}
                  className="w-full text-left p-4 hover:bg-gray-50/50 active:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className="flex items-center justify-center w-10 h-10 rounded-lg shrink-0"
                        style={{ backgroundColor: `${color}20`, color }}
                      >
                        {doc.external_url ? <ExternalLink className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span
                          className="inline-block px-2 py-0.5 text-xs font-medium rounded-full mb-1"
                          style={{ backgroundColor: `${color}20`, color }}
                        >
                          {getDocTypeLabel(doc.doc_type)}
                        </span>
                        <h3 className="text-sm font-semibold text-gray-900 truncate">{doc.name}</h3>
                        {doc.valid_until && (
                          <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                            <Clock className="w-3 h-3" />
                            <span>do {formatDate(doc.valid_until)}</span>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-1 mt-1">
                          {isExpired && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium bg-red-100 text-red-700 rounded">
                              <AlertTriangle className="w-3 h-3" />
                              Vypršelo
                            </span>
                          )}
                          {isExpiringSoon && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium bg-yellow-100 text-yellow-700 rounded">
                              <Clock className="w-3 h-3" />
                              Brzy vyprší
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <ChevronDown className={cn("w-4 h-4 text-gray-300 transition-transform mt-1", isExpanded && "rotate-180")} />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 animate-fade-in">
                    <div className="border-t border-gray-100 pt-3 space-y-2">
                      {doc.valid_from && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-20 shrink-0">Platnost od</span>
                          <span className="text-gray-700">{formatDate(doc.valid_from)}</span>
                        </div>
                      )}
                      {doc.valid_until && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-20 shrink-0">Platnost do</span>
                          <span className="text-gray-700">{formatDate(doc.valid_until)}</span>
                          {daysLeft !== null && (
                            <span className={cn(
                              "text-xs font-medium",
                              isExpired ? "text-red-600" : isExpiringSoon ? "text-yellow-600" : "text-gray-500"
                            )}>
                              ({isExpired ? `${Math.abs(daysLeft)} dní po` : `za ${daysLeft} dní`})
                            </span>
                          )}
                        </div>
                      )}
                      {doc.notes && (
                        <div className="flex gap-2 text-sm">
                          <span className="text-gray-400 text-xs font-medium w-20 shrink-0 pt-0.5">Poznámka</span>
                          <span className="text-gray-700 whitespace-pre-wrap">{doc.notes}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-2">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleOpenDocument(doc); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                        >
                          {doc.external_url ? <ExternalLink className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                          {doc.external_url ? 'Otevřít odkaz' : 'Stáhnout'}
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); openEditForm(doc); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Upravit
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleDelete(doc); }}
                          disabled={deleting === doc.id}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {deleting === doc.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          Smazat
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Action Button */}
      {!loading && (
        <button
          onClick={openAddForm}
          className="fixed bottom-20 right-4 z-30 flex items-center justify-center w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 active:scale-90 transition-all"
          title={t.doc.addDoc}
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Add/Edit Document Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => {
              setShowForm(false);
              resetForm();
            }}
          />
          <div className="relative w-full max-w-lg bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white flex items-center justify-between px-5 py-4 border-b border-gray-100 rounded-t-2xl z-10">
              <h2 className="text-lg font-semibold text-gray-900">
                {editingDoc ? 'Upravit dokument' : t.doc.addDoc}
              </h2>
              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="p-1 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.doc.name} *
                </label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  placeholder="Název dokumentu"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t.doc.type}
                </label>
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as CarDocument['doc_type'])}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {DOC_TYPES.map((dt) => (
                    <option key={dt.value} value={dt.value}>
                      {dt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Source toggle */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Zdroj
                </label>
                <div className="flex rounded-lg border border-gray-300 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setFormSource('file')}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium transition-colors',
                      formSource === 'file'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-600 hover:bg-gray-50'
                    )}
                  >
                    <Upload className="w-4 h-4" />
                    {t.doc.upload}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormSource('url')}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium transition-colors',
                      formSource === 'url'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-600 hover:bg-gray-50'
                    )}
                  >
                    <LinkIcon className="w-4 h-4" />
                    {t.doc.externalUrl}
                  </button>
                </div>
              </div>

              {/* File upload or URL */}
              {formSource === 'file' ? (
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 px-4 py-6 border-2 border-dashed border-gray-300 rounded-lg text-sm text-gray-500 hover:border-blue-400 hover:text-blue-500 transition-colors"
                  >
                    <Upload className="w-5 h-5" />
                    {formFile ? formFile.name : 'Klikněte pro výběr souboru (max 10 MB)'}
                  </button>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    URL adresa
                  </label>
                  <input
                    type="url"
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}

              {/* Validity dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t.doc.validFrom}
                  </label>
                  <input
                    type="date"
                    value={formValidFrom}
                    onChange={(e) => setFormValidFrom(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t.doc.validUntil}
                  </label>
                  <input
                    type="date"
                    value={formValidUntil}
                    onChange={(e) => setFormValidUntil(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Poznámky
                </label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={formSaving}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {formSaving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  {t.app.save}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  {t.app.cancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
