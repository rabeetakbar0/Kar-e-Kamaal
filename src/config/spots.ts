import { isValidCoordinates, parseCoordinateInput } from '../utils/geo';

export interface CollectionSpot {
  id: string;
  name: string;
  address?: string;
  lat: number;
  lng: number;
  hours?: string;
  contactName?: string;
  phone?: string;
  contactDetails?: string;
}

export interface DriveConfig {
  title: string;
  subtitle: string;
  spots: CollectionSpot[];
  isUsingEnv: boolean;
}

const DEFAULT_SPOTS: CollectionSpot[] = [
  {
    id: 'default-1',
    name: 'Volunteer Home — Ferozepur Road',
    address: 'Near Arfa Software Technology Park, Lahore',
    lat: 31.4758,
    lng: 74.3426,
    hours: '9:00 AM – 6:00 PM',
    contactName: 'Kaar-e-Kamal Volunteer',
    contactDetails: 'Add volunteer phone number in .env to enable calling',
  },
  {
    id: 'default-2',
    name: 'Volunteer Home — Barki Road',
    address: 'Barki Road, Lahore',
    lat: 31.4697,
    lng: 74.4525,
    hours: '9:00 AM – 5:00 PM',
    contactName: 'Kaar-e-Kamal Volunteer',
    contactDetails: 'Add volunteer phone number in .env to enable calling',
  },
  {
    id: 'default-3',
    name: 'Volunteer Home — Gulberg III',
    address: 'Near Liberty Roundabout, Gulberg III, Lahore',
    lat: 31.5117,
    lng: 74.3441,
    hours: '10:00 AM – 8:00 PM',
    contactName: 'Kaar-e-Kamal Volunteer',
    contactDetails: 'Add volunteer phone number in .env to enable calling',
  },
];

function getEnvString(key: string): string | undefined {
  const val = import.meta.env[key];
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function getOptionalString(record: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return undefined;
}

function parseJsonSpots(rawJson: string): CollectionSpot[] {
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) return [];
    const results: CollectionSpot[] = [];

    parsed.forEach((entry, index) => {
      if (!entry || typeof entry !== 'object') return;
      const record = entry as Record<string, unknown>;
      const lat = Number(record.lat ?? record.latitude);
      const lng = Number(record.lng ?? record.lon ?? record.longitude);
      const parsedCoords =
        isValidCoordinates(lat, lng)
          ? { lat, lng }
          : typeof record.coords === 'string'
            ? parseCoordinateInput(record.coords)
            : null;

      if (!parsedCoords) return;

      results.push({
        id: getOptionalString(record, 'id') ?? `spot-${index + 1}`,
        name: getOptionalString(record, 'name') ?? `Collection Point ${index + 1}`,
        address: getOptionalString(record, 'address'),
        lat: parsedCoords.lat,
        lng: parsedCoords.lng,
        hours: getOptionalString(record, 'hours'),
        contactName: getOptionalString(record, 'contactName', 'contact_name', 'contact', 'person'),
        phone: getOptionalString(record, 'phone'),
        contactDetails: getOptionalString(record, 'contactDetails', 'contact_details', 'details'),
      });
    });

    return results;
  } catch {
    return [];
  }
}

function parseNumberedEnvSpots(): CollectionSpot[] {
  const spots: CollectionSpot[] = [];

  for (let i = 1; i <= 10; i++) {
    const coordsRaw = getEnvString(`VITE_SPOT_${i}_COORDS`) ?? getEnvString(`VITE_SPOT_${i}_URL`);
    const latRaw = getEnvString(`VITE_SPOT_${i}_LAT`);
    const lngRaw = getEnvString(`VITE_SPOT_${i}_LNG`);

    let coords = parseCoordinateInput(coordsRaw);
    if (!coords && latRaw && lngRaw) {
      const lat = Number(latRaw);
      const lng = Number(lngRaw);
      if (isValidCoordinates(lat, lng)) {
        coords = { lat, lng };
      }
    }

    if (!coords) continue;

    spots.push({
      id: `env-spot-${i}`,
      name: getEnvString(`VITE_SPOT_${i}_NAME`) ?? `Collection Point ${i}`,
      address: getEnvString(`VITE_SPOT_${i}_ADDRESS`),
      lat: coords.lat,
      lng: coords.lng,
      hours: getEnvString(`VITE_SPOT_${i}_HOURS`),
      contactName:
        getEnvString(`VITE_SPOT_${i}_CONTACT_NAME`) ??
        getEnvString(`VITE_SPOT_${i}_CONTACT`),
      phone: getEnvString(`VITE_SPOT_${i}_PHONE`),
      contactDetails:
        getEnvString(`VITE_SPOT_${i}_CONTACT_DETAILS`) ??
        getEnvString(`VITE_SPOT_${i}_DETAILS`),
    });
  }

  return spots;
}

export function loadDriveConfig(): DriveConfig {
  const title = getEnvString('VITE_DRIVE_TITLE') ?? 'Winter Clothes Drive';
  const subtitle = getEnvString('VITE_DRIVE_SUBTITLE') ?? 'Kaar-e-Kamal ITU';

  const jsonRaw = getEnvString('VITE_COLLECTION_SPOTS');
  if (jsonRaw) {
    const jsonSpots = parseJsonSpots(jsonRaw);
    if (jsonSpots.length > 0) {
      return { title, subtitle, spots: jsonSpots, isUsingEnv: true };
    }
  }

  const numberedSpots = parseNumberedEnvSpots();
  if (numberedSpots.length > 0) {
    return { title, subtitle, spots: numberedSpots, isUsingEnv: true };
  }

  return { title, subtitle, spots: DEFAULT_SPOTS, isUsingEnv: false };
}
