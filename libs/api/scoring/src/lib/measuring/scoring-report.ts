import { Fit } from '@tender-radar/common/interface';
import { GOOD_SCORE, POSSIBLE_SCORE, toFit } from '@tender-radar/common/utils';
import { ClaudeUsage } from '../claude-scorer';
import { SCORING_VERSION } from '../scoring-prompt';
import { Measurement } from './measure-scoring';
import { costOf, ModelPrice } from './model-price';

const FITS = [Fit.GOOD, Fit.POSSIBLE, Fit.POOR];

const FIT_NAMES: Readonly<Record<Fit, string>> = {
	[Fit.GOOD]: 'Good fit',
	[Fit.POSSIBLE]: 'Possible fit',
	[Fit.POOR]: 'Not a fit',
};

export interface ScoringRun {
	model: string;
	price: ModelPrice;
	usage: ClaudeUsage;
	/** `YYYY-MM-DD` */
	date: string;
	measurements: readonly Measurement[];
}

export interface ScoringReport {
	fileName: string;
	/** Markdown. */
	text: string;
}

export function scoringReport(run: ScoringRun): ScoringReport {
	const { model, date, measurements } = run;
	const wrong = measurements.filter((measurement) => !isRight(measurement));
	const sections = [
		`# ${model}, version ${SCORING_VERSION}`,
		`Measured on ${date}. The [README](README.md) says what these numbers mean, and what they don't.`,
		summary(run),
		precisionAndRecall(measurements),
		groups(measurements),
		`## Wrong scores`,
		...(wrong.length ? wrong.map(wrongScore) : ['None.']),
		`## All scores`,
		allScores(measurements),
	];
	return {
		fileName: `${date}-${model}-v${SCORING_VERSION}.md`,
		text: sections.join('\n\n') + '\n',
	};
}

function summary({ usage, price, measurements }: ScoringRun): string {
	const missed = measurements.filter(
		(measurement) => measurement.notice.fit === Fit.GOOD && fitOf(measurement) === Fit.POOR,
	);
	return table(
		['Result', ''],
		[
			['Right', share(measurements.filter(isRight).length, measurements.length)],
			[`Good fits scored below ${POSSIBLE_SCORE}`, `${missed.length}`],
			['Cost', `$${costOf(usage, price).toFixed(3)}`],
			['Calls', `${usage.calls}`],
			['Input tokens', `${usage.inputTokens}`],
			['Output tokens', `${usage.outputTokens}`],
		],
	);
}

function precisionAndRecall(measurements: readonly Measurement[]): string {
	const row = (name: string, fits: readonly Fit[]) => {
		const labelled = measurements.filter(({ notice }) => fits.includes(notice.fit));
		const scored = measurements.filter((measurement) => isOneOf(fits, fitOf(measurement)));
		const both = scored.filter(({ notice }) => fits.includes(notice.fit)).length;
		return [name, share(both, scored.length), share(both, labelled.length)];
	};
	return table(
		['Group', 'Precision', 'Recall'],
		[
			row(`Good, ${GOOD_SCORE} and up`, [Fit.GOOD]),
			row(`Worth reading, ${POSSIBLE_SCORE} and up`, [Fit.GOOD, Fit.POSSIBLE]),
		],
	);
}

function groups(measurements: readonly Measurement[]): string {
	return table(
		['Label', ...FITS.map((fit) => `Scored as ${FIT_NAMES[fit].toLowerCase()}`), 'No valid answer'],
		FITS.map((label) => {
			const fits = measurements.filter(({ notice }) => notice.fit === label).map(fitOf);
			return [
				FIT_NAMES[label],
				...[...FITS, null].map((fit) => `${fits.filter((other) => other === fit).length}`),
			];
		}),
	);
}

function wrongScore({ notice, result }: Measurement): string {
	const isFailed = result instanceof Error;
	return [
		`### [${notice.publicationNumber}](${notice.link}): ${FIT_NAMES[notice.fit].toLowerCase()}, ${isFailed ? 'no valid answer' : `scored ${result.value}`}`,
		plain(notice.title),
		`- **Label:** ${notice.reason}\n- **Claude:** ${plain(isFailed ? result.message : result.reason.en)}`,
	].join('\n\n');
}

function allScores(measurements: readonly Measurement[]): string {
	return table(
		['Notice', 'Label', 'Score', 'Right'],
		measurements.map((measurement) => {
			const { notice, result } = measurement;
			return [
				`[${notice.publicationNumber}](${notice.link})`,
				FIT_NAMES[notice.fit],
				result instanceof Error ? '–' : `${result.value}`,
				isRight(measurement) ? 'yes' : 'no',
			];
		}),
	);
}

function isRight(measurement: Measurement): boolean {
	return fitOf(measurement) === measurement.notice.fit;
}

function fitOf({ result }: Measurement): Fit | null {
	return result instanceof Error ? null : toFit(result.value);
}

function isOneOf(fits: readonly Fit[], fit: Fit | null): boolean {
	return fit !== null && fits.includes(fit);
}

function share(count: number, total: number): string {
	return total ? `${count} of ${total} (${Math.round((count / total) * 100)}%)` : 'none';
}

function table(header: string[], rows: string[][]): string {
	return [header, header.map(() => '---'), ...rows]
		.map((cells) => `| ${cells.join(' | ')} |`)
		.join('\n');
}

/** Other people and the model write these texts, so nothing in them may work as Markdown or HTML. */
function plain(text: string): string {
	return text.replace(/\s+/g, ' ').replace(/[\\`*_[\]<>|#&~]/g, '\\$&');
}
