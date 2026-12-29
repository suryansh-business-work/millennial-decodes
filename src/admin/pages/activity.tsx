import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs, { type Dayjs } from 'dayjs';
import { useData, when } from '../api';
import { Card, Hint, Page, Rows, SearchBox, State, Trouble, useQuery } from '../ui';
import { Tabs } from './posts';

const SIZE = 50, VIA = [['any', 'Everything'], ['admin', 'Admin panel'], ['mcp', 'MCP']] as const;
export default function Activity() {
  const q = useQuery(), via = q.oneOf('via', VIA.map((v) => v[0]), 'any'), search = q.get('q'), day = (k: string) => { const d = dayjs(q.get(k)); return q.get(k) && d.isValid() ? d : null; }, from = day('from'), to = day('to');
  const { data, error, loading, reload } = useData<any[]>('list_activity', { via, page: q.page, pageSize: SIZE, ...(search ? { search } : {}), ...(from ? { from: from.startOf('day').toISOString() } : {}), ...(to ? { to: to.endOf('day').toISOString() } : {}) });
  const pick = (k: string, label: string, o: object) => <DatePicker label={label} value={day(k)} disableFuture format="D MMM YYYY" onChange={(v: Dayjs | null) => { if (!v) q.set({ [k]: null }); else if (v.isValid() && v.year() > 2000) q.set({ [k]: v.format('YYYY-MM-DD') }); }} slotProps={{ textField: { size: 'small', sx: { width: { xs: '100%', sm: 190 } } }, field: { clearable: true } }} {...o} />;
  return (
    <Page title="Activity" intro="Who changed what, and when. Kept for 180 days.">
      <Stack direction="row" sx={{ gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}><Tabs label="Where it came from" value={via} all={VIA} set={(v) => q.set({ via: v === 'any' ? null : v })} />{pick('from', 'From', { maxDate: to ?? undefined })}{pick('to', 'To', { minDate: from ?? undefined })}<Box sx={{ flex: 1 }} /><SearchBox label="Search activity" value={search} onChange={(v) => q.set({ q: v })} /></Stack>
      {error && <Trouble text={error} retry={reload} />}
      <Card flush><Rows label="Activity" rows={data} loading={loading} id={(l) => l._id} empty="Nothing in this time." columns={[
        { head: 'What', cell: (l) => <><Typography sx={{ fontWeight: 700, fontSize: '.95rem', '&::first-letter': { textTransform: 'uppercase' } }}>{l.action.replaceAll('_', ' ')}</Typography><Hint sx={{ overflowWrap: 'anywhere' }}>{l.summary}</Hint></> }, { head: 'Result', cell: (l) => <State is={l.ok ? 'done' : 'failed'} /> }, { head: 'Who', wide: true, cell: (l) => <>{l.actor}<Hint>{l.via === 'mcp' ? 'MCP' : l.via === 'admin' ? 'Admin panel' : 'By itself'}</Hint></> }, { head: 'When', cell: (l) => <Hint>{when(l.at)}</Hint> },
      ]} /></Card>
      <Stack direction="row" sx={{ mt: 2, gap: 1, justifyContent: 'center' }}>{q.page > 1 && <Button onClick={() => q.set({ page: q.page - 1 })}>Newer</Button>}{data?.length === SIZE && <Button onClick={() => { q.set({ page: q.page + 1 }); scrollTo({ top: 0 }); }}>Older</Button>}</Stack>
    </Page>
  );
}
