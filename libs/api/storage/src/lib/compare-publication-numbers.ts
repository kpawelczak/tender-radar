/**
 * Orders publication numbers such as `851976-2026` from the oldest to the newest. TED counts up
 * during a year and starts again in the next one.
 */
export function comparePublicationNumbers(a: string, b: string): number {
	const [numberA, yearA] = a.split('-').map(Number);
	const [numberB, yearB] = b.split('-').map(Number);
	return yearA - yearB || numberA - numberB;
}
