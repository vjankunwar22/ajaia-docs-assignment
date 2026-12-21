'use client';

import { useRef, useState } from 'react';
import { AlertCircle, FileUp, UploadCloud, X } from 'lucide-react';
import type { DocumentDetail } from '@/lib/types';

const ALLOWED_EXTENSIONS = ['.txt', '.md', '.docx'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

interface FileImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (doc: DocumentDetail) => void;
}

export function FileImportModal({ open, onClose, onImported }: FileImportModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function pickFile(file: File | null) {
    setError(null);
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const lower = file.name.toLowerCase();
    const isValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!isValidExt) {
      setSelectedFile(null);
      setError(`Unsupported file type. Please upload a .txt, .md, or .docx file.`);
      return;
    }

    if (file.size === 0) {
      setSelectedFile(null);
      setError('The selected file is empty.');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setSelectedFile(null);
      setError('File exceeds the 5 MB upload limit.');
      return;
    }

    setSelectedFile(file);
    const derived = file.name
      .replace(/\.[^.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    setCustomTitle(derived);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    pickFile(dropped);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a file to import.');
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (customTitle.trim()) {
        formData.append('title', customTitle.trim());
      }

      const res = await fetch('/api/documents/import', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Import failed.');
        return;
      }

      setSelectedFile(null);
      setCustomTitle('');
      onImported(data.document);
    } catch {
      setError('Network error while uploading file.');
    } finally {
      setUploading(false);
    }
  }

  function handleClose() {
    if (uploading) return;
    setError(null);
    setSelectedFile(null);
    setCustomTitle('');
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <FileUp className="h-5 w-5 text-indigo-600" />
            <h2 id="import-modal-title" className="text-base font-semibold text-slate-900">
              Import File into Editable Document
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
              dragging
                ? 'border-indigo-500 bg-indigo-50/50'
                : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 hover:bg-slate-50'
            }`}
          >
            <UploadCloud className="mb-2.5 h-9 w-9 text-indigo-500" />
            {selectedFile ? (
              <div>
                <p className="text-sm font-semibold text-slate-900">{selectedFile.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {(selectedFile.size / 1024).toFixed(1)} KB · Click to choose a different file
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-medium text-slate-800">
                  Drop a file here, or <span className="text-indigo-600">browse</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Converts your file directly into a rich-text Ajaia document
                </p>
              </div>
            )}
            <input
              ref={inputRef}
              type="file"
              accept=".txt,.md,.docx"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              className="hidden"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">Supported file types:</span>{' '}
            <code>.txt</code>, <code>.md</code>, and <code>.docx</code> (up to 5 MB). Headings,
            emphasis, and lists in Markdown and Word files are preserved.
          </div>

          {selectedFile && (
            <div>
              <label htmlFor="import-title" className="mb-1 block text-xs font-medium text-slate-700">
                Document Title
              </label>
              <input
                id="import-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                maxLength={160}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                placeholder="Imported document title"
              />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={uploading}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 disabled:opacity-50"
            >
              {uploading ? 'Importing...' : 'Import & Open'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
