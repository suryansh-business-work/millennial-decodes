import { existsSync } from 'node:fs';
import path from 'node:path';
import maxmind, { type AsnResponse, type CityResponse, type Reader, type Response } from 'maxmind';

/** Where an address is, read from files on this server (scripts/geo.mjs). Without the files the places stay empty. */

const dir = path.resolve(process.env.GEO_DIR ?? 'geo');
const opened = new Map<string, Promise<Reader<Response> | null>>();
function reader<T extends Response>(file: string): Promise<Reader<T> | null> {
  let r = opened.get(file);
  if (!r) {
    const full = path.join(dir, file);
    r = existsSync(full) ? maxmind.open(full).catch((e) => { console.error('geo', e); return null; }) : Promise.resolve(null);
    opened.set(file, r);
  }
  return r as Promise<Reader<T> | null>;
}

export interface Place { country?: string; countryCode?: string; region?: string; city?: string; latitude?: number; longitude?: number; network?: string }

export async function placeOf(ip: string): Promise<Place> {
  if (!maxmind.validate(ip)) return {};
  const [city, asn] = await Promise.all([reader<CityResponse>('city.mmdb'), reader<AsnResponse>('asn.mmdb')]);
  const c = city?.get(ip), a = asn?.get(ip);
  return {
    country: c?.country?.names.en, countryCode: c?.country?.iso_code, region: c?.subdivisions?.[0]?.names.en, city: c?.city?.names.en,
    latitude: c?.location?.latitude, longitude: c?.location?.longitude, network: a?.autonomous_system_organization,
  };
}
