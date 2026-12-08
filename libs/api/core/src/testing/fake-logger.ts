export function fakeLogger() {
	return { info: vi.fn<Console['info']>(), warn: vi.fn<Console['warn']>() };
}
