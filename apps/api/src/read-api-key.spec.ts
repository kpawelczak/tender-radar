import { GetParameterCommandOutput, ParameterNotFound } from '@aws-sdk/client-ssm';
import { ParameterClient, readApiKey } from './read-api-key';

function fakeClient(value?: string) {
	const output: GetParameterCommandOutput = { Parameter: { Value: value }, $metadata: {} };
	return { send: vi.fn<ParameterClient['send']>().mockResolvedValue(output) };
}

describe('readApiKey', () => {
	it('gives the key from the settings without asking AWS', async () => {
		const client = fakeClient('key-from-aws');

		const key = await readApiKey({ ANTHROPIC_API_KEY: 'key-from-settings' }, client);

		expect(key).toBe('key-from-settings');
		expect(client.send).not.toHaveBeenCalled();
	});

	it('gives the decrypted key from the parameter', async () => {
		const client = fakeClient('key-from-aws');

		const key = await readApiKey({ ANTHROPIC_API_KEY_PARAMETER: '/keys/claude' }, client);

		expect(key).toBe('key-from-aws');
		expect(client.send).toHaveBeenCalledExactlyOnceWith(
			expect.objectContaining({ input: { Name: '/keys/claude', WithDecryption: true } }),
		);
	});

	it('prefers the parameter when the settings also have a key', async () => {
		const environment = {
			ANTHROPIC_API_KEY: 'key-from-settings',
			ANTHROPIC_API_KEY_PARAMETER: '/keys/claude',
		};

		const key = await readApiKey(environment, fakeClient('key-from-aws'));

		expect(key).toBe('key-from-aws');
	});

	it('names the missing setting when there is neither a key nor a parameter', async () => {
		const reading = readApiKey({}, fakeClient('key-from-aws'));

		await expect(reading).rejects.toThrow('The setting ANTHROPIC_API_KEY is missing');
	});

	it('names the parameter and keeps the cause when AWS cannot read it', async () => {
		const cause = new ParameterNotFound({ message: 'not found', $metadata: {} });
		const client = fakeClient();
		client.send.mockRejectedValue(cause);

		const reading = readApiKey({ ANTHROPIC_API_KEY_PARAMETER: '/keys/claude' }, client);

		await expect(reading).rejects.toMatchObject({
			message: 'Cannot read the parameter /keys/claude',
			cause,
		});
	});

	it('names the parameter when it has no value', async () => {
		const reading = readApiKey({ ANTHROPIC_API_KEY_PARAMETER: '/keys/claude' }, fakeClient());

		await expect(reading).rejects.toThrow('The setting /keys/claude is missing');
	});
});
