import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { UPDATE_REPO, checkForUpdate, type CheckResult } from '../lib/update';
import { applyUpdate } from '../lib/applyUpdate';

/** "Check for updates" in Settings. Hidden when the build has no repository. */
export default function UpdateCheckRow() {
  const [result, setResult] = useState<CheckResult | 'checking' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  if (!UPDATE_REPO) return null;

  const check = async () => {
    setProblem(null);
    setResult('checking');
    setResult(await checkForUpdate());
  };

  const found = result && result !== 'checking' && result.status === 'update' ? result.update : null;
  const status =
    result === 'checking' ? 'Checking…'
    : found ? `Version ${found.version} is available.`
    : result?.status === 'current' ? 'You have the latest version.'
    : result?.status === 'failed' ? "Couldn't check right now. Try again later."
    : '';

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
      <Button variant="outlined" size="small" onClick={check} disabled={result === 'checking'}>
        Check for updates
      </Button>
      {found && (
        <Button variant="contained" size="small" onClick={async () => setProblem(await applyUpdate(found))}>
          Update now
        </Button>
      )}
      {(problem || status) && (
        <Typography variant="body2" color="text.secondary" role="status" sx={{ minWidth: 0, flex: '1 1 180px' }}>
          {problem ?? status}
        </Typography>
      )}
      {problem && found && <Link href={found.pageUrl}>Release page</Link>}
    </Box>
  );
}
