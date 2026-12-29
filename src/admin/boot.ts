/** What the server tells the panel when it starts. See layouts/Panel.astro. */
export interface Boot {
  view: 'panel' | 'login' | 'consent'; base: string; site: string; next?: string;
  user?: { name: string; email: string };
  consent?: { app: string; host: string } | { problem: string };
}
export const boot = JSON.parse(document.getElementById('boot')!.textContent!) as Boot;
/** Addresses from the server are complete. Here only the path is needed, so it also works on a copy of the site. */
export const local = (u?: string | null) => u?.replace(boot.site, '') ?? undefined;
