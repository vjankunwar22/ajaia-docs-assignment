'use client';

import { useState } from 'react';
import { AlertCircle, FileUp, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FileUpload, FileUploadContent, FileUploadItem } from '@/components/ui/file-upload';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { DocumentDetail } from '@/lib/types';

const ALLOWED_EXTENSIONS = ['.txt', '.md', '.docx'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

interface FileImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: (doc: DocumentDetail) => void;
}

export function FileImportModal({ open, onClose, onImported }: FileImportModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pickFiles(files: File[]) {
    setError(null);
    const file = files[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const lower = file.name.toLowerCase();
    const isValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
    if (!isValidExt) {
      setSelectedFile(null);
      setError('Unsupported file type. Please upload a .txt, .md, or .docx file.');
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

      toast.success(`Imported "${data.document.title}"`);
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
    <Dialog open={open} onOpenChange={(next) => !next && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <FileUp className="size-4 text-primary" />
            <DialogTitle className="font-display text-2xl font-normal">
              Import into editable doc
            </DialogTitle>
          </div>
          <DialogDescription>
            Drop a Markdown, Word, or plain-text file to convert it directly into an editable
            document.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <FileUpload
            accept=".txt,.md,.docx"
            disabled={uploading}
            value={selectedFile ? [selectedFile] : []}
            onValueChange={pickFiles}
            icon={<UploadCloud className="mb-2 size-8 text-primary/80" />}
            content={
              selectedFile ? (
                <FileUploadContent>
                  <FileUploadItem
                    file={selectedFile}
                    onRemove={() => {
                      setSelectedFile(null);
                      setCustomTitle('');
                    }}
                  />
                </FileUploadContent>
              ) : null
            }
          >
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Click to browse</span> or drop a file
              here
            </p>
            <div className="mt-2.5 flex items-center gap-1.5">
              <Badge variant="secondary" className="font-mono text-[10px]">
                .txt
              </Badge>
              <Badge variant="secondary" className="font-mono text-[10px]">
                .md
              </Badge>
              <Badge variant="secondary" className="font-mono text-[10px]">
                .docx
              </Badge>
              <span className="font-mono text-[11px] text-muted-foreground">· max 5 MB</span>
            </div>
          </FileUpload>

          {selectedFile && (
            <div className="space-y-1.5">
              <Label htmlFor="import-title" className="text-xs font-medium">
                Document title
              </Label>
              <Input
                id="import-title"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                maxLength={160}
                placeholder="Imported document title"
              />
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs">{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="pt-1">
            <Button type="button" variant="outline" onClick={handleClose} disabled={uploading}>
              Cancel
            </Button>
            <Button type="submit" disabled={!selectedFile || uploading}>
              {uploading ? 'Importing…' : 'Import & Open'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
