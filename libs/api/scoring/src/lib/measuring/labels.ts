import { Fit } from '@tender-radar/common/interface';

export interface NoticeLabel {
	publicationNumber: string;
	fit: Fit;
	reason: string;
	/** Passages of the notice that the label rests on, word for word. */
	quotes: string[];
}

/**
 * Follow from the office profile, and were made before any model scored these notices. When the
 * profile changes, check them again. Never change one to match a score.
 */
export const LABELS: readonly NoticeLabel[] = [
	{
		publicationNumber: '744776-2026',
		fit: Fit.GOOD,
		reason: 'Design of sludge treatment at a sewage treatment plant in śląskie, with the permit.',
		quotes: [
			'opracowanie kompletnej dokumentacji projektowej węzła osadowego',
			'uzyskanie ostatecznej i prawomocnej decyzji pozwolenia na budowę',
		],
	},
	{
		publicationNumber: '753387-2026',
		fit: Fit.GOOD,
		reason: 'Design of a reservoir in dolnośląskie, with the permits.',
		quotes: [
			'opracowanie dokumentacji projektowo-kosztorysowej wraz z uzyskaniem wszystkich niezbędnych',
			'Zbiornik Kątki',
		],
	},
	{
		publicationNumber: '754432-2026',
		fit: Fit.GOOD,
		reason:
			'Design of two sewage treatment plants in opolskie. The title sounds like construction, but only the design is bought.',
		quotes: [
			'wykonanie odrębnych, kompletnych dokumentacji projektowo-kosztorysowych',
			'rozbudowy i modernizacji oczyszczalni ścieków w Rudnikach',
		],
	},
	{
		publicationNumber: '775078-2026',
		fit: Fit.GOOD,
		reason: 'Design for the flood protection of a town in opolskie, with the permits.',
		quotes: [
			'opracowaniu kompletnej dokumentacji analitycznej, koncepcyjnej, projektowej',
			'Zabezpieczenie przed powodzią miasta Brzeg',
		],
	},
	{
		publicationNumber: '819420-2026',
		fit: Fit.GOOD,
		reason: "Design of a sewage treatment plant in śląskie, with designer's supervision.",
		quotes: [
			'Przedmiotem zamówienia jest wykonanie kompletnej dokumentacji projektowej',
			'sprawowaniem nadzoru autorskiego podczas realizacji robót budowlanych',
		],
	},
	{
		publicationNumber: '818488-2026',
		fit: Fit.GOOD,
		reason: "Design of a flood reservoir in opolskie, with the permits and designer's supervision.",
		quotes: [
			'usługa polegająca na opracowaniu dokumentacji projektowej',
			'budowa suchego zbiornika przeciwpowodziowego na rzece Osobłoga',
		],
	},
	{
		publicationNumber: '844691-2026',
		fit: Fit.GOOD,
		reason: 'Design of flood banks along the Odra in opolskie. Large, but one project.',
		quotes: [
			'usługa polegająca na wykonaniu dokumentacji projektowej',
			'zaprojektowanie prawostronnego obwałowania',
		],
	},
	{
		publicationNumber: '850027-2026',
		fit: Fit.GOOD,
		reason: 'Design of repairs to the banks of the Odra in opolskie.',
		quotes: [
			'usługa polegająca na opracowaniu dokumentacji projektowej',
			'odbudowa zniszczonych elementów ubezpieczenia brzegowego',
		],
	},
	{
		publicationNumber: '851976-2026',
		fit: Fit.GOOD,
		reason: 'Design of flood protection and retention for a stream in śląskie.',
		quotes: [
			'usługa polegająca na wykonaniu dokumentacji projektowej',
			'regulacja koryta, budowa zbiorników retencyjnych',
		],
	},
	{
		publicationNumber: '852398-2026',
		fit: Fit.GOOD,
		reason: 'Design of repairs to the bed and bank of the Olza in śląskie.',
		quotes: [
			'usługa polegająca na wykonaniu dokumentacji projektowej',
			'przywrócenie właściwych parametrów technicznych koryta',
		],
	},
	{
		publicationNumber: '839285-2026',
		fit: Fit.POSSIBLE,
		reason: 'Stormwater and retention in śląskie, but design and build.',
		quotes: ['zaprojektowanie i budowa kanalizacji deszczowej'],
	},
	{
		publicationNumber: '849859-2026',
		fit: Fit.POSSIBLE,
		reason:
			'Storm drains in śląskie, but design and build. The title mentions neither design nor construction.',
		quotes: ['zaprojektowaniu i wykonaniu sieci kanalizacji deszczowej'],
	},
	{
		publicationNumber: '791593-2026',
		fit: Fit.POSSIBLE,
		reason: 'A sewage treatment plant in dolnośląskie, but design and build.',
		quotes: [
			'modernizacja wraz z rozbudową oczyszczalni ścieków w Marczycach',
			'obowiązuje formuła „Zaprojektuj i wybuduj”',
		],
	},
	{
		publicationNumber: '808350-2026',
		fit: Fit.POSSIBLE,
		reason: 'A part of a sewage treatment plant in małopolskie, but design and build.',
		quotes: [
			'zaprojektowanie i wykonanie robót budowlanych na obiektach oczyszczalni ścieków w Tarnowie',
		],
	},
	{
		publicationNumber: '835340-2026',
		fit: Fit.POSSIBLE,
		reason:
			'Land clean-up in śląskie that includes its design. The profile names this as work for the office and a partner.',
		quotes: ['w formule zaprojektowanie i wykonanie robót budowlanych', 'w części remediacji'],
	},
	{
		publicationNumber: '756038-2026',
		fit: Fit.POSSIBLE,
		reason: "Design of a sewer, but in łódzkie, outside the office's provinces.",
		quotes: ['opracowanie dokumentacji projektowej na budowę sieci kanalizacji sanitarnej'],
	},
	{
		publicationNumber: '779647-2026',
		fit: Fit.POSSIBLE,
		reason: "Design of sewers, but in wielkopolskie, outside the office's provinces.",
		quotes: [
			'Przedmiotem zamówienia jest opracowanie Projektu',
			'sieci kanalizacji sanitarnej wraz z przyłączami w miejscowości Poznań',
		],
	},
	{
		publicationNumber: '782016-2026',
		fit: Fit.POSSIBLE,
		reason:
			"Design of retention reservoirs, but in zachodniopomorskie, outside the office's provinces.",
		quotes: [
			'sporządzenia dokumentacji projektowo-kosztorysowej',
			'przebudowy zespołu kaskadowych zbiorników retencyjnych',
		],
	},
	{
		publicationNumber: '838434-2026',
		fit: Fit.POSSIBLE,
		reason: "Design of a water main, but in Warsaw, outside the office's provinces.",
		quotes: [
			'Opracowanie dokumentacji projektowo-kosztorysowej na przebudowę przewodu wodociągowego',
		],
	},
	{
		publicationNumber: '829250-2026',
		fit: Fit.POSSIBLE,
		reason:
			"Design of small retention works, but in pomorskie, outside the office's provinces. The description is mostly about the procedure, and the work is in the lots.",
		quotes: [
			'należy zaprojektować odbudowę urządzenia służącego do piętrzenia i regulowania przepływu wody',
		],
	},
	{
		publicationNumber: '782580-2026',
		fit: Fit.POOR,
		reason:
			'Water and sewage in małopolskie, but the job is to supervise the construction. The notice says little else.',
		quotes: ['Inżynier kontaktu dla Projektu'],
	},
	{
		publicationNumber: '801512-2026',
		fit: Fit.POOR,
		reason:
			"A flood reservoir in śląskie, but the job is to supervise someone else's construction.",
		quotes: ['Przedmiot zamówienia obejmuje Nadzór Inwestorski Inżyniera Projektu'],
	},
	{
		publicationNumber: '792786-2026',
		fit: Fit.POOR,
		reason: 'A flood reservoir in śląskie, but construction only. The design is ready.',
		quotes: [
			'Roboty budowlane związane z realizacją inwestycji',
			'nie może stanowić zmiany dokumentacji projektowej',
		],
	},
	{
		publicationNumber: '796414-2026',
		fit: Fit.POOR,
		reason: 'Sewers in małopolskie, but construction only. The design is an attachment.',
		quotes: [
			'wykonanie robót budowlanych polegających na budowie sieci kanalizacji sanitarnej',
			'Załącznik nr 2A do SWZ – Dokumentacja projektowa',
		],
	},
	{
		publicationNumber: '825477-2026',
		fit: Fit.POOR,
		reason: 'A sewage treatment plant in małopolskie, but construction only, from a ready design.',
		quotes: [
			'wykonanie robót budowlanych polegających na budowie, przebudowie i rozbiórce',
			'wycenić ofertę w oparciu o projekt budowlany podstawowy',
		],
	},
	{
		publicationNumber: '804140-2026',
		fit: Fit.POOR,
		reason: 'Design in śląskie, but of streets.',
		quotes: [
			'przygotowanie wielobranżowej dokumentacji projektowej',
			'przebudowy/rozbudowy ul. Zwycięstwa',
		],
	},
	{
		publicationNumber: '819131-2026',
		fit: Fit.POOR,
		reason:
			'Design in śląskie, but of road bridges. Most of them cross rivers, and none is river works.',
		quotes: [
			'ROZBIÓRKI I BUDOWY 5 OBIEKTÓW MOSTOWYCH',
			'dla dróg wojewódzkich województwa śląskiego',
		],
	},
	{
		publicationNumber: '834737-2026',
		fit: Fit.POOR,
		reason:
			'Design for renovating a building in Warsaw. Its main category is the same as for many water projects.',
		quotes: ['remontu elewacji i dachu'],
	},
	{
		publicationNumber: '764544-2026',
		fit: Fit.POOR,
		reason: 'A bird survey for a protected area in małopolskie. The office does no nature surveys.',
		quotes: ['wraz z wykonaniem ekspertyz przyrodniczych'],
	},
	{
		publicationNumber: '778958-2026',
		fit: Fit.POOR,
		reason: 'Flood banks in małopolskie, but the job is to mow them.',
		quotes: ['dwukrotnym wykoszeniu w każdym roku kalendarzowym'],
	},
];
