import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { plural, when } from './api';
import { Num, Nums } from './pages/dashboard';
import { EDGE, I, P, Y } from './theme';
import { Tabs } from './pages/posts';
import { Card, Empty, Hint, Rows } from './ui';

export const PERIODS = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['0', 'All time']] as const;
export const Period = ({ value, set }: { value: string; set(v: string): void }) => <Tabs label="Period" value={value} all={PERIODS} set={set} />;

const names = new Intl.DisplayNames(['en'], { type: 'language' });
const language = (code: string) => { try { return code === 'Unknown' ? code : names.of(code) ?? code; } catch { return code; } };

const PARTS: [string, string][] = [['source', 'Where they came from'], ['country', 'Countries'], ['city', 'Cities'], ['region', 'States and regions'], ['device', 'Devices'], ['os', 'Systems'], ['browser', 'Browsers and apps'], ['network', 'Internet providers'], ['language', 'Languages'], ['referrer', 'Referring sites']];

/** A count per name, with a bar as long as its share. */
function Shares({ title, rows, total }: { title: string; rows: { name: string; clicks: number }[]; total: number }) {
  return (
    <Card title={title}>{rows.length ? <Box component="ul" aria-label={title} sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: .75 }}>{rows.map((r) => (
      <Box component="li" key={r.name} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1.5, px: 1, py: .5, borderRadius: 2, background: `linear-gradient(90deg, ${Y} ${(r.clicks / total) * 100}%, #F6F5EF 0)` }}>
        <Typography sx={{ fontSize: '.92rem', fontWeight: 600, overflowWrap: 'anywhere' }}>{r.name}</Typography><Typography sx={{ fontSize: '.92rem', fontWeight: 800, flex: 'none' }}>{r.clicks.toLocaleString('en-IN')}</Typography>
      </Box>
    ))}</Box> : <Empty>Nothing yet.</Empty>}</Card>
  );
}

export function LinkStats({ stats: s }: { stats: any }) {
  const most = Math.max(1, ...s.daily.map((d: any) => d.clicks));
  return (
    <>
      <Nums>
        <Num n={s.clicks} name="clicks" /><Num n={s.visitors} name="different visitors" />{s.averageSecondsOnPage !== null && <Num n={s.averageSecondsOnPage} name="average seconds on the page" />}{s.averageScrolledPercent !== null && <Num n={s.averageScrolledPercent} name="average percent read" />}
      </Nums>
      <Card title={s.days ? 'Clicks per day' : 'Clicks per day, last 30 days'} hint={`${s.lastClickAt ? `Last click ${when(s.lastClickAt)}. ` : ''}${plural(s.previews, 'preview')} drawn by apps and bots, not counted as clicks.`} sx={{ mb: 2.5 }}>
        <Stack role="img" aria-label={`Clicks per day, at most ${most}`} direction="row" sx={{ height: 140, alignItems: 'flex-end', gap: '2px', borderBottom: `2px solid ${I}` }}>
          {s.daily.map((d: any) => <Box key={d.date} title={`${d.date}: ${plural(d.clicks, 'click')}`} sx={{ flex: 1, minWidth: 0, height: `${(d.clicks / most) * 100}%`, minHeight: d.clicks ? 3 : 0, background: P, borderRadius: '3px 3px 0 0' }} />)}
        </Stack>
        <Stack direction="row" sx={{ justifyContent: 'space-between', pt: .5, borderColor: EDGE }}><Hint>{s.daily[0]?.date}</Hint><Hint>{s.daily.at(-1)?.date}</Hint></Stack>
      </Card>
      <Box sx={{ columnCount: { xs: 1, md: 2, xl: 3 }, columnGap: 2.5, mb: 2.5, '& > *': { breakInside: 'avoid', mb: 2.5 } }}>
        {PARTS.map(([k, title]) => <Shares key={k} title={title} total={s.clicks || 1} rows={k === 'language' ? s.breakdowns[k].map((r: any) => ({ ...r, name: language(r.name) })) : s.breakdowns[k]} />)}
      </Box>
    </>
  );
}

const place = (c: any) => [c.city, c.region, c.country].filter(Boolean).join(', ') || 'Unknown';

export function Clicks({ data }: { data: any }) {
  return (
    <Rows label="Single clicks" rows={data?.clicks} id={(c: any) => c.id} empty="No clicks in this period." columns={[
      { head: 'When', cell: (c: any) => <><Box sx={{ fontWeight: 700 }}>{when(c.at)}</Box>{c.bot && <Hint>Preview or bot</Hint>}</> },
      { head: 'Where from', cell: (c: any) => <><Box>{place(c)}</Box><Hint sx={{ overflowWrap: 'anywhere' }}>{[c.ip, c.network].filter(Boolean).join(' · ')}</Hint></> },
      { head: 'Came from', cell: (c: any) => <><Box>{c.source}</Box><Hint sx={{ overflowWrap: 'anywhere' }}>{c.referrer ?? `/post/${c.code}`}</Hint></> },
      { head: 'Device', wide: true, cell: (c: any) => <Box title={c.ua}>{[c.model, c.os, c.browser].filter((x) => x && x !== 'Unknown').join(', ') || 'Unknown'}<Hint>{[c.screen && `screen ${c.screen}`, c.connection, c.languages ?? c.language, c.timezone].filter(Boolean).join(' · ')}</Hint></Box> },
      { head: 'Reading', wide: true, cell: (c: any) => (c.seconds === undefined ? <Hint>Not known</Hint> : <>{c.seconds} s<Hint>{c.scrolled ?? 0}% read</Hint></>) },
    ]} />
  );
}

/** The licence of the places database asks for this line. */
export const Credit = () => <Hint sx={{ mt: 2 }}>Places are estimates from the address. <a href="https://db-ip.com" target="_blank" rel="noopener">IP Geolocation by DB-IP</a></Hint>;
