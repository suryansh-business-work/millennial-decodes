import type { VideoView } from './types';

/** What the player needs to change the language. Left out when a video has one language only. */
export const tracksJson = (v: VideoView) => (v.tracks.length > 1 ? JSON.stringify(v.tracks.map((t) => ({ lang: t.language, src: t.media.webUrl || t.media.url, hd: t.media.webUrl ? t.media.url : '', length: t.media.duration ?? 0, poster: t.poster ?? '', chapters: t.chapters }))) : undefined);
/** Marks a part of the page that belongs to one language of a video. */
export const partOf = (v: VideoView, i: number) => (v.tracks.length > 1 ? { 'data-part': `${v._id} ${v.tracks[i]!.language}`, hidden: i > 0 } : {});
