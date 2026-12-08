import { Fit } from '@tender-radar/common/interface';
import { tenderScore } from '@tender-radar/common/interface/testing';
import { SCORING_VERSION } from '../scoring-prompt';
import { LabelledNotice } from './labelled-notices';
import { Measurement } from './measure-scoring';
import { scoringReport, ScoringRun } from './scoring-report';
import { labelledNotice } from './testing/labelled-notice';

function run(changes: Partial<ScoringRun> = {}): ScoringRun {
	return {
		model: 'claude-sonnet-5-5',
		price: { input: 2, output: 10 },
		usage: { calls: 1, inputTokens: 0, outputTokens: 0 },
		date: '2026-12-08',
		measurements: [],
		...changes,
	};
}

function scored(fit: Fit, value: number, notice: Partial<LabelledNotice> = {}): Measurement {
	return { notice: labelledNotice({ fit, ...notice }), result: tenderScore({ value }) };
}

function failed(fit: Fit): Measurement {
	return { notice: labelledNotice({ fit }), result: new Error('The answer is not valid') };
}

describe('scoringReport', () => {
	it('is named after the date, the model and the version', () => {
		const { fileName, text } = scoringReport(run());

		expect(fileName).toBe(`2026-12-08-claude-sonnet-5-5-v${SCORING_VERSION}.md`);
		expect(text).toContain(`# claude-sonnet-5-5, version ${SCORING_VERSION}\n`);
		expect(text).toContain('Measured on 2026-12-08.');
	});

	it('counts a score as right when it falls in the labelled group', () => {
		const measurements = [
			scored(Fit.GOOD, 80),
			scored(Fit.GOOD, 79),
			scored(Fit.POSSIBLE, 79),
			scored(Fit.POSSIBLE, 40),
			scored(Fit.POSSIBLE, 39),
			scored(Fit.POOR, 39),
			scored(Fit.POOR, 40),
			failed(Fit.POOR),
		];

		const { text } = scoringReport(run({ measurements }));

		expect(text).toContain('| Right | 4 of 8 (50%) |');
	});

	it('counts the good fits that nobody would read', () => {
		const measurements = [
			scored(Fit.GOOD, 39),
			scored(Fit.GOOD, 40),
			scored(Fit.POSSIBLE, 10),
			failed(Fit.GOOD),
		];

		const { text } = scoringReport(run({ measurements }));

		expect(text).toContain('| Good fits scored below 40 | 1 |');
	});

	it('gives precision and recall for both groups', () => {
		const measurements = [
			scored(Fit.GOOD, 90),
			scored(Fit.GOOD, 85),
			scored(Fit.GOOD, 60),
			scored(Fit.GOOD, 10),
			scored(Fit.POSSIBLE, 80),
			scored(Fit.POSSIBLE, 50),
			failed(Fit.POSSIBLE),
			scored(Fit.POOR, 45),
			scored(Fit.POOR, 5),
		];

		const { text } = scoringReport(run({ measurements }));

		expect(text).toContain('| Good, 80 and up | 2 of 3 (67%) | 2 of 4 (50%) |');
		expect(text).toContain('| Worth reading, 40 and up | 5 of 6 (83%) | 5 of 7 (71%) |');
	});

	it('has no precision when no score is high enough', () => {
		const measurements = [scored(Fit.GOOD, 10)];

		const { text } = scoringReport(run({ measurements }));

		expect(text).toContain('| Good, 80 and up | none | 0 of 1 (0%) |');
	});

	it('shows where the notices of each label ended up', () => {
		const measurements = [
			scored(Fit.GOOD, 90),
			scored(Fit.GOOD, 50),
			failed(Fit.GOOD),
			scored(Fit.POOR, 5),
		];

		const { text } = scoringReport(run({ measurements }));

		expect(text).toContain('| Good fit | 1 | 1 | 0 | 1 |');
		expect(text).toContain('| Possible fit | 0 | 0 | 0 | 0 |');
		expect(text).toContain('| Not a fit | 0 | 0 | 1 | 0 |');
	});

	it('gives the cost and what it comes from', () => {
		const usage = { calls: 31, inputTokens: 100_000, outputTokens: 12_345 };

		const { text } = scoringReport(run({ usage, price: { input: 2, output: 10 } }));

		expect(text).toContain('| Cost | $0.323 |');
		expect(text).toContain('| Calls | 31 |');
		expect(text).toContain('| Input tokens | 100000 |');
		expect(text).toContain('| Output tokens | 12345 |');
	});

	it('lists each wrong score with both reasons, and no right one', () => {
		const measurements: Measurement[] = [
			{
				notice: labelledNotice({
					publicationNumber: '1-2026',
					link: 'https://ted.example/1-2026',
					title: 'Projekt wału',
					fit: Fit.GOOD,
					reason: 'Design of a flood bank.',
				}),
				result: tenderScore({ value: 30, reason: { pl: 'Budowa.', en: 'Looks like building.' } }),
			},
			scored(Fit.GOOD, 90, { publicationNumber: '2-2026' }),
		];

		const { text } = scoringReport(run({ measurements }));

		const wrongScores = text.slice(text.indexOf('## Wrong'), text.indexOf('## All'));
		expect(wrongScores).toBe(
			'## Wrong scores\n\n' +
				'### [1-2026](https://ted.example/1-2026): good fit, scored 30\n\n' +
				'Projekt wału\n\n' +
				'- **Label:** Design of a flood bank.\n' +
				'- **Claude:** Looks like building.\n\n',
		);
	});

	it('lists an answer that is not valid as wrong, with the error', () => {
		const { text } = scoringReport(run({ measurements: [failed(Fit.POOR)] }));

		expect(text).toContain(': not a fit, no valid answer');
		expect(text).toContain('- **Claude:** The answer is not valid');
	});

	it('says so when every score is right', () => {
		const { text } = scoringReport(run({ measurements: [scored(Fit.GOOD, 90)] }));

		expect(text).toContain('## Wrong scores\n\nNone.\n');
	});

	it('lists every score', () => {
		const measurements = [
			scored(Fit.GOOD, 90, { publicationNumber: '1-2026', link: 'https://ted.example/1' }),
			scored(Fit.POOR, 55, { publicationNumber: '2-2026', link: 'https://ted.example/2' }),
		];

		const { text } = scoringReport(run({ measurements }));

		expect(text).toContain(
			'| [1-2026](https://ted.example/1) | Good fit | 90 | yes |\n' +
				'| [2-2026](https://ted.example/2) | Not a fit | 55 | no |\n',
		);
	});

	it('shows a text from the notice as it is, even when it looks like Markdown or HTML', () => {
		const title = 'Budowa\n# <img src=x> [link](https://evil.example)';

		const { text } = scoringReport(run({ measurements: [scored(Fit.GOOD, 10, { title })] }));

		expect(text).toContain('Budowa \\# \\<img src=x\\> \\[link\\](https://evil.example)');
	});
});
