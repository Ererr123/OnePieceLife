import { useRef, useState } from 'react';
import { PortraitCropper } from './PortraitCropper';
import { loadImage } from './portraitImage';

/**
 * Upload or replace the wanted-poster photo. After picking a file the
 * player frames it in the crop editor; the result is shrunk in the browser
 * (see portraitImage.ts) and stored in the save. It's never sent anywhere.
 */
export function PortraitPicker({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (portrait: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** The decoded upload while the crop editor is open. */
  const [editing, setEditing] = useState<ImageBitmap | null>(null);

  const closeEditor = () => {
    editing?.close();
    setEditing(null);
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      setEditing(await loadImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = ''; // allow picking the same file again
    }
  };

  return (
    <div className="text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn px-2 py-1 text-xs" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Processing…' : value ? 'Change photo' : 'Upload photo'}
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="hidden"
          aria-label="Wanted poster photo"
          onChange={(e) => void pick(e.target.files?.[0])}
        />
      </div>
      {editing && (
        <PortraitCropper
          image={editing}
          onCancel={closeEditor}
          onConfirm={(portrait) => {
            onChange(portrait);
            closeEditor();
          }}
        />
      )}
      {error && (
        <p role="alert" className="mt-1 font-semibold text-blood">
          {error}
        </p>
      )}
    </div>
  );
}
