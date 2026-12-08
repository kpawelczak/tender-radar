import { Environment, requiredCount, requiredSetting } from '@tender-radar/api/core';

export interface ScoringSettings {
	/** The ID of a Claude model, such as `claude-sonnet-5-5`. */
	model: string;
	/** How many requests one run may send, including retries. */
	maxCalls: number;
}

export function readScoringSettings(environment: Environment): ScoringSettings {
	return {
		model: requiredSetting(environment, 'SCORING_MODEL'),
		maxCalls: requiredCount(environment, 'SCORING_MAX_CALLS'),
	};
}
