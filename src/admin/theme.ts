import { createTheme } from '@mui/material/styles';
import type {} from '@mui/x-date-pickers/themeAugmentation';

/** Millennial Decodes in Material UI: black on white and yellow, pink for the one thing to press. */
export const Y = '#FFD400', P = '#FF3D7F', I = '#111111', SOFT = '#F6F5EF', EDGE = '#DAD9D0', MUTE = '#5A5A54';
const LETTERS = "'Titan One', 'Arial Black', sans-serif", line = `2px solid ${I}`;

export const theme = createTheme({
  // Black as the main colour keeps every label, tab and checkbox readable. Pink is on the filled buttons.
  palette: {
    primary: { main: I, contrastText: '#FFFFFF' }, secondary: { main: P, light: '#FFE3EC', contrastText: I }, warning: { main: Y, light: '#FFF6C7', contrastText: I }, error: { main: '#B3123F' }, success: { main: '#1B7A3D', light: '#D3F3DA' }, info: { main: '#1F4FA3' },
    background: { default: SOFT, paper: '#FFFFFF' }, text: { primary: I, secondary: MUTE }, divider: EDGE,
  },
  shape: { borderRadius: 4 }, // so borderRadius: 3 in an sx means 12px
  typography: {
    fontFamily: "'Bricolage Grotesque Variable', system-ui, sans-serif", fontSize: 15,
    h1: { fontFamily: LETTERS, fontSize: '2rem', lineHeight: 1.1 }, h2: { fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.25 }, h3: { fontSize: '1.05rem', fontWeight: 800, lineHeight: 1.3 },
    button: { textTransform: 'none', fontWeight: 700 }, subtitle2: { fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: { styleOverrides: { a: { color: 'inherit' }, code: { fontFamily: "ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace", fontSize: '.92em' }, ':focus-visible': { outline: `3px solid ${P}`, outlineOffset: 2 }, '@media (prefers-reduced-motion: reduce)': { '*, *::before, *::after': { animationDuration: '.01ms !important', transitionDuration: '.01ms !important' } } } },
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: {
      defaultProps: { disableElevation: true, variant: 'outlined' },
      styleOverrides: {
        root: { borderRadius: 10, border: line, minHeight: 40, paddingInline: 16, whiteSpace: 'nowrap', transition: 'transform .12s, box-shadow .12s, background .12s', '&:hover': { border: line, transform: 'translate(-1px, -1px)', boxShadow: `3px 3px 0 ${I}` }, '&:active': { transform: 'none', boxShadow: 'none' }, '&.Mui-disabled': { borderColor: '#B9B8AF', color: '#6B6B64' }, '&.Mui-focusVisible': { outline: `3px solid ${P}`, outlineOffset: 2 } },
        sizeSmall: { minHeight: 34, paddingInline: 12, fontSize: '.875rem' },
        contained: { background: P, color: I, '&:hover': { background: P }, '&.Mui-disabled': { background: '#ECEBE3' } },
        outlined: { background: '#FFFFFF', color: I, '&:hover': { background: Y } },
        text: { border: '2px solid transparent', textDecoration: 'underline', textUnderlineOffset: 3, '&:hover': { border: '2px solid transparent', boxShadow: 'none', transform: 'none', background: SOFT } },
      },
      variants: [{ props: { variant: 'outlined', color: 'error' }, style: { color: '#B3123F', borderColor: '#B3123F', '&:hover': { background: '#FFF0F4', borderColor: '#B3123F', boxShadow: '3px 3px 0 #B3123F' } } }],
    },
    MuiIconButton: { styleOverrides: { root: { color: 'inherit', '&.Mui-focusVisible': { outline: `3px solid ${P}`, outlineOffset: 1 } } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { rounded: { borderRadius: 12 } } },
    MuiAccordion: { defaultProps: { disableGutters: true, slotProps: { heading: { component: 'h2' }, transition: { unmountOnExit: false } } }, styleOverrides: { root: { border: line, borderRadius: '16px !important', '&::before': { display: 'none' }, overflow: 'hidden', '& + &': { marginTop: 12 } } } },
    MuiAccordionSummary: { styleOverrides: { root: { minHeight: 56, paddingInline: 20, '&:hover': { background: SOFT }, '&.Mui-expanded': { borderBottom: `2px solid ${EDGE}` }, '&.Mui-focusVisible': { background: '#FFF6C7' } }, content: { alignItems: 'center', gap: 12, marginBlock: 12 } } },
    MuiAccordionDetails: { styleOverrides: { root: { padding: 20 } } },
    MuiDialog: { styleOverrides: { paper: { border: `3px solid ${I}`, borderRadius: 20, boxShadow: `6px 6px 0 ${I}` } } },
    MuiDialogTitle: { styleOverrides: { root: { fontFamily: LETTERS, fontWeight: 400, fontSize: '1.4rem', lineHeight: 1.2 } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '12px 24px 20px', gap: 4 } } },
    MuiTextField: { defaultProps: { fullWidth: true, size: 'small' } },
    MuiOutlinedInput: { styleOverrides: { root: { background: '#FFFFFF', borderRadius: 10, '& .MuiOutlinedInput-notchedOutline': { borderColor: '#77766E' }, '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: I } } } },
    MuiInputLabel: { styleOverrides: { root: { color: MUTE } } },
    MuiFormHelperText: { styleOverrides: { root: { marginInline: 2, fontSize: '.8125rem', lineHeight: 1.45, color: MUTE, '&.Mui-error': { color: '#B3123F', fontWeight: 700 } } } },
    MuiInputBase: { styleOverrides: { input: { '&::placeholder': { color: '#6B6B64', opacity: 1 } } } },
    MuiTabs: { styleOverrides: { root: { borderBottom: line, minHeight: 44 }, indicator: { height: 5, background: P, borderRadius: '5px 5px 0 0' } } },
    MuiTab: { styleOverrides: { root: { minHeight: 44, color: MUTE, fontSize: '.95rem', '&.Mui-selected': { color: I }, '&.Mui-focusVisible': { background: '#FFF6C7' } } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 700, borderRadius: 8 } } },
    MuiTableCell: { styleOverrides: { root: { borderColor: EDGE, padding: '10px 14px', fontSize: '.92rem' }, head: { fontWeight: 800, background: SOFT, whiteSpace: 'nowrap' } } },
    MuiAlert: { styleOverrides: { root: { border: line, borderRadius: 14, color: I, alignItems: 'center', '& .MuiAlert-icon': { color: I }, '@media (max-width: 600px)': { flexWrap: 'wrap', '& .MuiAlert-message': { flex: '1 1 calc(100% - 40px)' }, '& .MuiAlert-action': { flexBasis: '100%', margin: 0, padding: '4px 0 8px 34px' } } }, message: { overflow: 'visible', minWidth: 0, overflowWrap: 'anywhere' } } },
    MuiTooltip: { defaultProps: { arrow: true }, styleOverrides: { tooltip: { background: I, fontSize: '.8125rem' }, arrow: { color: I } } },
    MuiPickersOutlinedInput: { styleOverrides: { root: { background: '#FFFFFF', borderRadius: 10 }, notchedOutline: { borderColor: '#77766E' } } },
    MuiToggleButtonGroup: { styleOverrides: { root: { borderRadius: 10 } } },
    MuiToggleButton: { styleOverrides: { root: { borderRadius: 10, border: line, color: I, textTransform: 'none', fontWeight: 700, paddingBlock: 6, '&.Mui-selected, &.Mui-selected:hover': { background: I, color: Y }, '&.Mui-focusVisible': { outline: `3px solid ${P}`, zIndex: 1 } } } },
    MuiLinearProgress: { styleOverrides: { root: { height: 10, borderRadius: 9, border: line, background: '#FFFFFF' }, bar: { background: P } } },
    MuiPaginationItem: { styleOverrides: { root: { fontWeight: 700, '&.Mui-selected, &.Mui-selected:hover': { background: I, color: Y } } } },
    MuiMenu: { styleOverrides: { paper: { border: line, borderRadius: 12, boxShadow: `4px 4px 0 ${I}` } } },
    MuiAutocomplete: { styleOverrides: { paper: { border: line, borderRadius: 12 } } },
    MuiPickerPopper: { styleOverrides: { paper: { border: line, borderRadius: 14, boxShadow: `4px 4px 0 ${I}` } } },
  },
});
