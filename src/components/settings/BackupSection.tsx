import { useRef, useState } from 'react';
import Button from '@mui/material/Button';
import { SettingRow } from './SettingsBits';
import { applyBackup, backupFileName, createBackup, parseBackup } from '../../lib/backup';

/** Save everything kept on this device to a file, or load it back from one. */
export default function BackupSection() {
  const input = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');

  const save = async () => {
    const name = backupFileName();
    const file = new File([JSON.stringify(createBackup(), null, 2)], name, { type: 'application/json' });
    try {
      // Phones: the share sheet can put it in Files or Drive
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
        setNote('Backup saved.');
        return;
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    setNote('Backup saved to your downloads.');
  };

  const restore = async (file?: File) => {
    if (!file) return;
    const backup = parseBackup(await file.text());
    if (!backup) {
      setNote('That file is not a Kinelle backup.');
      return;
    }
    const n = applyBackup(backup);
    setNote(`Restored ${n} saved item${n === 1 ? '' : 's'}. Reloading…`);
    setTimeout(() => window.location.reload(), 800);
  };

  return (
    <SettingRow
      label="Backup and restore"
      description={note || 'Save your progress, My List and settings to a file, or load them from one. Restoring replaces what is here.'}
      control={
        <>
          <Button variant="outlined" onClick={() => void save()}>Save</Button>
          <Button variant="outlined" onClick={() => input.current?.click()} sx={{ ml: 1 }}>Restore</Button>
          <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ''; }} />
        </>
      }
    />
  );
}
