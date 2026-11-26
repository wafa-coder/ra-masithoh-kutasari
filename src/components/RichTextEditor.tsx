import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Heading2,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
} from 'lucide-react';
import { apiUpload } from '../lib/api';
import { isSafeUrl } from '../lib/validators';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  id?: string;
}

export function RichTextEditor({ value, onChange, id }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '<p></p>';
    }
  }, [value]);

  function exec(command: string, commandValue?: string) {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  }

  function handleInsertLink() {
    setLinkError('');
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setLinkError('Masukkan alamat tautan terlebih dahulu.');
      return;
    }
    if (!isSafeUrl(trimmed)) {
      setLinkError('Tautan harus diawali dengan https:// atau http://');
      return;
    }
    exec('createLink', trimmed);
    setLinkUrl('');
    setLinkOpen(false);
  }

  async function handleImagePick(file: File | undefined) {
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiUpload<{ url: string }>('/api/admin/upload', formData);
      exec('insertImage', res.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah gambar.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="rounded-xl border border-border-hair bg-surface overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 px-3 py-2 border-b border-border-hair bg-surface-soft">
        <button
          type="button"
          onClick={() => exec('bold')}
          aria-label="Tebal"
          title="Tebal"
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-surface text-ink"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('italic')}
          aria-label="Miring"
          title="Miring"
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-surface text-ink"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', 'h2')}
          aria-label="Subjudul"
          title="Subjudul"
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-surface text-ink"
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertUnorderedList')}
          aria-label="Daftar butir"
          title="Daftar butir"
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-surface text-ink"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertOrderedList')}
          aria-label="Daftar bernomor"
          title="Daftar bernomor"
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-surface text-ink"
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setLinkOpen((prev) => !prev);
            setLinkError('');
          }}
          aria-label="Sisipkan tautan"
          title="Sisipkan tautan"
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg hover:bg-surface text-ink"
        >
          <LinkIcon className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          aria-label="Sisipkan gambar"
          title="Sisipkan gambar"
          className="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg hover:bg-surface text-xs font-medium text-ink"
        >
          <ImagePlus className="w-4 h-4" />
          <span>{uploading ? 'Mengunggah...' : 'Gambar'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => handleImagePick(e.target.files?.[0])}
        />
      </div>

      {linkOpen && (
        <div className="px-3 py-2.5 border-b border-border-hair bg-canvas flex flex-wrap items-center gap-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://contoh.com"
            className="w-full sm:w-auto sm:flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-border-hair bg-surface text-ink"
          />
          <button
            type="button"
            onClick={handleInsertLink}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-primary rounded-lg"
          >
            Pasang Tautan
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink"
          >
            Tutup
          </button>
          {linkError && <p className="w-full text-xs text-red-700">{linkError}</p>}
        </div>
      )}

      {uploadError && (
        <div className="px-3 py-2 bg-red-50 text-xs text-red-700 border-b border-red-200">
          {uploadError}
        </div>
      )}

      <div
        id={id}
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Isi berita"
        onInput={() => {
          if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
          }
        }}
        className="prose-article min-h-[220px] p-4 focus:outline-none text-base bg-surface"
      />
    </div>
  );
}
