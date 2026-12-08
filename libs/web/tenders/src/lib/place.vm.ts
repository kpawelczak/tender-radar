import { TenderPlace } from '@tender-radar/common/interface';

/** Poland's provinces by the first four characters of a NUTS code. Mazowieckie has two. */
const PROVINCES: Readonly<Record<string, string>> = {
	PL21: 'małopolskie',
	PL22: 'śląskie',
	PL41: 'wielkopolskie',
	PL42: 'zachodniopomorskie',
	PL43: 'lubuskie',
	PL51: 'dolnośląskie',
	PL52: 'opolskie',
	PL61: 'kujawsko-pomorskie',
	PL62: 'warmińsko-mazurskie',
	PL63: 'pomorskie',
	PL71: 'łódzkie',
	PL72: 'świętokrzyskie',
	PL81: 'lubelskie',
	PL82: 'podkarpackie',
	PL84: 'podlaskie',
	PL91: 'mazowieckie',
	PL92: 'mazowieckie',
};

/** Leaves out codes that don't belong to a province, such as `PLZZ`. */
export function provinces(place: TenderPlace): string[] {
	const names = place.regions
		.map((region) => PROVINCES[region.slice(0, 4)])
		.filter((name) => name !== undefined);
	return [...new Set(names)].map((name) => `woj. ${name}`);
}
