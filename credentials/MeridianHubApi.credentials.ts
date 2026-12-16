import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class MeridianHubApi implements ICredentialType {
	name = 'meridianHubApi';

	displayName = 'MeridianHub API';

	icon: Icon = { light: 'file:../nodes/MeridianHub/meridianhub.svg', dark: 'file:../nodes/MeridianHub/meridianhub.svg' };

	documentationUrl = 'https://meridianhub.net/integrations/docs';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Create a key in MeridianHub under Integrations → Discover → n8n. It starts with mh_live_.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://meridianhub.net',
			description: 'Leave as is unless MeridianHub support gives you a different address',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}/api/v1',
			url: '/me',
		},
	};
}
