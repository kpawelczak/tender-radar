import { GetParameterCommand, GetParameterCommandOutput } from '@aws-sdk/client-ssm';
import { Environment, requiredSetting } from '@tender-radar/api/core';

export interface ParameterClient {
	send(command: GetParameterCommand): Promise<GetParameterCommandOutput>;
}

/** On AWS, the key is in Parameter Store, and a setting has the parameter's name. */
export async function readApiKey(
	environment: Environment,
	client: ParameterClient,
): Promise<string> {
	const name = environment['ANTHROPIC_API_KEY_PARAMETER'];
	if (!name) return requiredSetting(environment, 'ANTHROPIC_API_KEY');

	const command = new GetParameterCommand({ Name: name, WithDecryption: true });
	const { Parameter } = await client.send(command).catch((error: Error) => {
		throw new Error(`Cannot read the parameter ${name}`, { cause: error });
	});
	return requiredSetting({ [name]: Parameter?.Value }, name);
}
