import { Fit } from '@tender-radar/common/interface';

export const FIT_CLASSES = {
	[Fit.GOOD]: { number: 'tr-color-good', bar: 'tr-bg-good' },
	[Fit.POSSIBLE]: { number: 'tr-color-possible', bar: 'tr-bg-possible' },
	[Fit.POOR]: { number: 'tr-color-poor', bar: 'tr-bg-poor' },
};
