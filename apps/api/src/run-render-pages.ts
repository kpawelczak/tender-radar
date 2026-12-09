import { requiredSetting } from '@tender-radar/api/core';
import { FilePageStore, renderPages, WebPageRenderer } from '@tender-radar/api/rendering';
import { toPolishTime } from '@tender-radar/common/utils';
import { openStorage } from './open-storage';

/** Renders the pages into a folder, for development. */
await renderPages({
	renderer: await WebPageRenderer.load(requiredSetting(process.env, 'WEB_SERVER_FOLDER')),
	storage: openStorage(process.env),
	pages: new FilePageStore(requiredSetting(process.env, 'PAGES_FOLDER')),
	logger: console,
	now: toPolishTime(new Date()),
});
