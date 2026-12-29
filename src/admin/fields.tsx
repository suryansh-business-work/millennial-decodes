import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import { yupResolver } from '@hookform/resolvers/yup';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { FormProvider, useController, useForm, useFormState, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { useBlocker } from 'react-router';
import type * as y from 'yup';
import { changed } from './api';
import { useFeedback } from './ui';

const unsaved = new Set<string>();
/** Every form with unsaved changes signs up here. LeaveGuard, once in the shell, asks for all of them. */
export function useGuard(dirty: boolean) {
  const id = useId();
  useEffect(() => { if (!dirty) return; unsaved.add(id); return () => { unsaved.delete(id); }; }, [dirty, id]);
}
/** Right after saving, when the page moves on before the form knows that it is clean. */
export const letGo = () => unsaved.clear();
/** Leaving with unsaved changes asks first, inside the panel and when the tab closes. */
export function LeaveGuard() {
  const { ask } = useFeedback(), place = (l: { pathname: string; search: string }) => l.pathname + (new URLSearchParams(l.search).get('tab') ?? ''), b = useBlocker(({ currentLocation: a, nextLocation: c }) => unsaved.size > 0 && place(a) !== place(c));
  useEffect(() => { if (b.state === 'blocked') void ask({ title: 'Leave without saving?', text: 'What you changed on this page is lost.', yes: 'Leave', danger: true }).then((ok) => (ok ? b.proceed() : b.reset())); }, [b.state]); // eslint-disable-line
  useEffect(() => { const stop = (e: BeforeUnloadEvent) => { if (unsaved.size) e.preventDefault(); }; addEventListener('beforeunload', stop); return () => removeEventListener('beforeunload', stop); }, []);
  return null;
}

export function useRules<T extends FieldValues>(rules: y.ObjectSchema<any>, values: T): UseFormReturn<T> {
  // Checked with every key, so a mistake shows at once and goes away at once.
  return useForm<T>({ resolver: yupResolver(rules) as never, defaultValues: values as never, mode: 'onChange' });
}
interface FormProps<T extends FieldValues> { rules: y.ObjectSchema<any>; values: T; save(v: T, form: UseFormReturn<T>): Promise<unknown>; children: ReactNode | ((form: UseFormReturn<T>) => ReactNode); button?: string; done?: string | ((r: any) => string); /** For forms that add something: empty again afterwards, and no question when leaving. */ fresh?: boolean; more?: ReactNode; label?: string; /** Passwords and keys: empty again after saving. */ forget?: string[] }
export function Form<T extends FieldValues>({ rules, values, save, children, button = 'Save', done = 'Saved', fresh, more, label, forget = [] }: FormProps<T>) {
  const form = useRules(rules, values), { toast } = useFeedback(), { isSubmitting, isDirty } = useFormState({ control: form.control }), [error, setError] = useState('');
  useGuard(!fresh && isDirty);
  const key = JSON.stringify(values), now = useRef(key);
  now.current = key;
  useEffect(() => { form.reset(JSON.parse(key)); }, [key]); // eslint-disable-line
  const submit = form.handleSubmit(async (v) => {
    setError('');
    const before = now.current;
    try { const r = await save(v as T, form); if (fresh) form.reset(values); else if (now.current === before) form.reset({ ...(v as T), ...Object.fromEntries(forget.map((k) => [k, ''])) }); toast(typeof done === 'string' ? done : done(r)); changed(); } catch (e) { setError((e as Error).message); }
  });
  return (
    <FormProvider {...form}><Box component="form" noValidate onSubmit={submit} aria-label={label}>
      <Stack spacing={2.25}>{typeof children === 'function' ? children(form) : children}
        {error && <Alert severity="error" sx={{ background: '#FFE8EE' }}>{error}</Alert>}
        <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}><Button type="submit" variant="contained" disabled={isSubmitting || (!fresh && !isDirty)} startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : undefined}>{button}</Button>{more}{!fresh && isDirty && !isSubmitting && <Typography variant="body2" role="status" sx={{ color: 'text.secondary' }}>Not saved yet</Typography>}</Stack>
      </Stack></Box></FormProvider>
  );
}

interface Common { name: string; label: string; hint?: ReactNode; disabled?: boolean }
export interface TextProps extends Common { rows?: number; maxRows?: number; best?: [number, number]; type?: string; placeholder?: string; autoComplete?: string; secret?: boolean; mono?: boolean; prefix?: string; inputRef?: Ref<any>; onKeyDown?(e: KeyboardEvent): void; lang?: string; needed?: boolean }
export function Text({ name, label, hint, rows, maxRows, best, type, placeholder, autoComplete, secret, mono, prefix, disabled, inputRef, onKeyDown, lang, needed }: TextProps) {
  const { field, fieldState: { error } } = useController({ name }), [shown, setShown] = useState(false), n = String(field.value ?? '').length;
  const count = best && <Box component="span" sx={{ display: 'block', fontWeight: n && (n < best[0] || n > best[1]) ? 700 : 400 }}>{n ? `${n} characters. ` : ''}Best between {best[0]} and {best[1]}.</Box>;
  return (
    <TextField {...field} value={field.value ?? ''} inputRef={(el) => { field.ref(el); if (typeof inputRef === 'function') inputRef(el); else if (inputRef) (inputRef as { current: unknown }).current = el; }} label={label} type={secret && !shown ? 'password' : secret ? 'text' : type} required={needed} disabled={disabled} placeholder={placeholder} autoComplete={autoComplete ?? 'off'} multiline={!!rows} minRows={rows} maxRows={maxRows ?? (rows ? Math.max(rows, 14) : undefined)} error={!!error} onKeyDown={onKeyDown}
      helperText={<>{error ? error.message : hint}{count}</>}
      slotProps={{
        inputLabel: { shrink: placeholder || prefix ? true : undefined }, formHelperText: { component: 'div' },
        htmlInput: { lang, spellCheck: type === 'url' || type === 'email' || secret ? false : undefined, style: mono ? { fontFamily: "ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace", fontSize: '.92rem', lineHeight: 1.6 } : undefined },
        input: { startAdornment: prefix ? <InputAdornment position="start">{prefix}</InputAdornment> : undefined, endAdornment: secret ? <InputAdornment position="end"><IconButton size="small" onClick={() => setShown(!shown)} aria-label={shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}>{shown ? <VisibilityOff /> : <Visibility />}</IconButton></InputAdornment> : undefined },
      }} />
  );
}
export const Num = ({ min, max, ...p }: Common & { min: number; max: number }) => {
  const { field, fieldState: { error } } = useController({ name: p.name });
  return <TextField {...field} inputRef={field.ref} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value === '' ? '' : Number(e.target.value))} type="number" label={p.label} disabled={p.disabled} error={!!error} helperText={error?.message ?? p.hint} slotProps={{ htmlInput: { min, max, inputMode: 'numeric' } }} />;
};
export function Toggle({ name, label, hint, disabled }: Common) {
  const { field } = useController({ name }), id = useId();
  return <FormControl disabled={disabled}><FormControlLabel control={<Switch checked={!!field.value} onChange={(_, v) => field.onChange(v)} onBlur={field.onBlur} color="secondary" slotProps={{ input: { ref: field.ref, 'aria-describedby': hint ? id : undefined } }} />} label={<Typography component="span" sx={{ fontWeight: 700 }}>{label}</Typography>} />{hint && <FormHelperText id={id} sx={{ ml: '58px', mt: -.5 }}>{hint}</FormHelperText>}</FormControl>;
}
export function Choice({ name, label, hint, options, disabled, number }: Common & { options: [string | number, string][]; number?: boolean }) {
  const { field, fieldState: { error } } = useController({ name });
  return <TextField {...field} inputRef={field.ref} value={options.some((o) => o[0] === field.value) ? field.value : ''} onChange={(e) => field.onChange(number ? Number(e.target.value) : e.target.value)} select label={label} disabled={disabled} error={!!error} helperText={error?.message ?? hint}>{options.map(([v, t]) => <MenuItem key={v} value={v}>{t}</MenuItem>)}</TextField>;
}
/** Several short words as chips. Enter or a comma adds one. */
export function Words({ name, label, hint, options = [], placeholder }: Common & { options?: string[]; placeholder?: string }) {
  const { field, fieldState: { error } } = useController({ name }), [typed, setTyped] = useState(''), value = (field.value ?? []) as string[];
  const add = (l: string[]) => field.onChange([...new Set([...value, ...l.map((s) => s.trim()).filter(Boolean)])]), wrong = Array.isArray(error) ? (error as { message?: string }[]).find(Boolean)?.message : error?.message;
  return (
    <Autocomplete multiple freeSolo options={options} value={value} inputValue={typed} filterSelectedOptions onChange={(_, v) => field.onChange([...new Set(v.map((s) => s.trim()).filter(Boolean))])}
      onInputChange={(_, v, why) => { if (why === 'input' && /[,\n]/.test(v)) { add(v.split(/[,\n]/)); setTyped(''); } else setTyped(v); }} onBlur={() => { if (typed.trim()) add([typed]); setTyped(''); field.onBlur(); }}
      renderInput={(p) => <TextField {...p} inputRef={field.ref} label={label} placeholder={value.length ? undefined : placeholder} error={!!error} helperText={wrong ?? hint} />} />
  );
}
/** One choice from a list, or something new. */
export function Pick({ name, label, hint, options }: Common & { options: { value: string; name: string }[] }) {
  const { field, fieldState: { error } } = useController({ name }), known = options.find((o) => o.value === field.value);
  return <Autocomplete freeSolo options={options.map((o) => o.name)} inputValue={known?.name ?? field.value ?? ''} value={known?.name ?? field.value ?? ''} onInputChange={(_, v) => { const next = options.find((o) => o.name === v)?.value ?? v; if (next !== field.value) field.onChange(next); }} onBlur={field.onBlur} renderInput={(p) => <TextField {...p} inputRef={field.ref} label={label} error={!!error} helperText={error?.message ?? hint} />} />;
}
/** Several from a list that already exists. The order stays as picked. */
export function Many({ name, label, hint, options, max }: Common & { options: { value: string; name: string }[]; max: number }) {
  const { field, fieldState: { error } } = useController({ name }), value = (field.value ?? []) as string[];
  return <Autocomplete multiple filterSelectedOptions options={options.map((o) => o.value)} value={value} getOptionLabel={(v) => options.find((o) => o.value === v)?.name ?? v} getOptionDisabled={() => value.length >= max} onChange={(_, v) => field.onChange(v)} onBlur={field.onBlur} renderInput={(p) => <TextField {...p} inputRef={field.ref} label={label} error={!!error} helperText={error?.message ?? hint} />} />;
}
/** A full hour of the day, kept as 0 to 23. */
export function Hour({ name, label, hint, disabled }: Common) {
  const { field, fieldState: { error } } = useController({ name });
  return <TimePicker label={label} disabled={disabled} views={['hours']} ampm format="h A" value={typeof field.value === 'number' ? dayjs().hour(field.value).minute(0) : null} onChange={(v: Dayjs | null) => field.onChange(v?.isValid() ? v.hour() : '')} slotProps={{ textField: { fullWidth: true, size: 'small', error: !!error, helperText: error?.message ?? hint, onBlur: field.onBlur } }} />;
}
export function DateTime({ name, label, hint }: Common) {
  const { field, fieldState: { error } } = useController({ name });
  /** The picker keeps quiet about a date that is only half filled in. It must not count as "no date". */
  const leave = (e: FocusEvent<HTMLElement>) => {
    const box = e.currentTarget;
    if (box.contains(e.relatedTarget)) return;
    const some = [...box.querySelectorAll('[role=spinbutton]')].some((s) => s.hasAttribute('aria-valuenow'));
    if (!field.value && some) field.onChange('half'); else if (field.value === 'half' && !some) field.onChange('');
    field.onBlur();
  };
  return <DateTimePicker label={label} value={field.value && field.value !== 'half' ? dayjs(field.value) : null} onChange={(v: Dayjs | null) => field.onChange(v?.isValid() ? v.toISOString() : v ? 'bad' : '')} disablePast ampm format="D MMM YYYY, h:mm A" slotProps={{ textField: { fullWidth: true, size: 'small', error: !!error, helperText: error?.message ?? hint, onBlur: leave }, field: { clearable: true } }} />;
}
