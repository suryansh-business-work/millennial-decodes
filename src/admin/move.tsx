import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { DoButton } from './ui';

/** Deleting a category or an author: its posts need a new home first. */
export function MoveAndDelete({ what, action, slug, name, others, always, then, note }: { what: string; action: string; slug: string; name: string; others: { slug: string; name: string }[]; /** Ask for a new home even when nothing uses it. */ always?: boolean; then(): unknown; note: string }) {
  const [open, setOpen] = useState(false), [to, setTo] = useState('');
  return (
    <><Button color="error" onClick={() => { setTo(''); setOpen(true); }} disabled={always && !others.length}>Delete</Button>
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xs" fullWidth aria-labelledby="move-title"><DialogTitle id="move-title">Delete {name}?</DialogTitle>
        <DialogContent><Stack spacing={2}><Typography>{note}</Typography>{others.length > 0 && <TextField select label={`Move its posts to this ${what}`} value={to} onChange={(e) => setTo(e.target.value)} sx={{ mt: 1 }}>{others.map((o) => <MenuItem key={o.slug} value={o.slug}>{o.name}</MenuItem>)}</TextField>}</Stack></DialogContent>
        <DialogActions><Button onClick={() => setOpen(false)}>Cancel</Button><DoButton color="error" disabled={always && !to} action={action} input={{ slug, ...(to ? { moveTo: to } : {}) }} done="Deleted" then={async () => { setOpen(false); await then(); }}>Delete</DoButton></DialogActions></Dialog></>
  );
}
