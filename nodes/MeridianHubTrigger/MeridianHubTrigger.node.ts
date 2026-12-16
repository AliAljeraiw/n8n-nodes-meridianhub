import { createHmac, timingSafeEqual } from 'crypto';
import type {
	IDataObject,
	IHookFunctions,
	IHttpRequestMethods,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const TOLERANCE_SECONDS = 300;

/** MeridianHub signs each delivery: `meridianhub-signature: t=<unix>,v1=<hex HMAC-SHA256 of "t.body">`. */
export function verifyMeridianHubSignature(secret: string, body: string, header: string | undefined, now = Math.floor(Date.now() / 1000)) {
	if (!secret || !header) return false;
	const parts: Record<string, string> = {};
	for (const part of header.split(',')) {
		const at = part.indexOf('=');
		if (at > 0) parts[part.slice(0, at).trim()] = part.slice(at + 1).trim();
	}
	const timestamp = Number(parts.t);
	if (!Number.isInteger(timestamp) || Math.abs(now - timestamp) > TOLERANCE_SECONDS || !/^[a-f0-9]{64}$/.test(parts.v1 ?? '')) {
		return false;
	}
	const expected = createHmac('sha256', secret).update(`${timestamp}.${body}`, 'utf8').digest();
	return timingSafeEqual(expected, Buffer.from(parts.v1, 'hex'));
}

async function api(this: IHookFunctions, method: IHttpRequestMethods, path: string, body?: IDataObject) {
	const credentials = await this.getCredentials('meridianHubApi');
	const base = String(credentials.baseUrl || 'https://meridianhub.net').replace(/\/+$/, '');
	return (await this.helpers.httpRequestWithAuthentication.call(this, 'meridianHubApi', {
		method,
		url: `${base}/api/v1${path}`,
		body,
		json: true,
	})) as IDataObject;
}

export class MeridianHubTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'MeridianHub Trigger',
		name: 'meridianHubTrigger',
		icon: { light: 'file:../MeridianHub/meridianhub.svg', dark: 'file:../MeridianHub/meridianhub.svg' },
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description: 'Starts the workflow when something happens in MeridianHub',
		defaults: { name: 'MeridianHub Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'meridianHubApi', required: true }],
		webhooks: [{ name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'webhook' }],
		properties: [
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				required: true,
				default: 'lead.created',
				options: [
					{ name: 'Capture Inquiry Received', value: 'capture.inquiry_received', description: 'A confirmed inquiry from a Capture page' },
					{ name: 'Contact Created', value: 'contact.created' },
					{ name: 'Follow-Up Completed', value: 'follow_up.completed' },
					{ name: 'Lead Created', value: 'lead.created', description: 'A lead arrived in the Lead Inbox' },
				],
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				options: [
					{
						displayName: 'Include Contact Details',
						name: 'includeContactDetails',
						type: 'boolean',
						default: true,
						description: 'Whether deliveries include name, email and phone. Off sends IDs only.',
					},
				],
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node');
				return typeof data.webhookId === 'string' && typeof data.signingSecret === 'string';
			},
			async create(this: IHookFunctions): Promise<boolean> {
				const created = await api.call(this, 'POST', '/webhooks', {
					target_url: this.getNodeWebhookUrl('default'),
					events: [this.getNodeParameter('event') as string],
					source: 'n8n',
					include_contact_details: (this.getNodeParameter('options', {}) as IDataObject).includeContactDetails !== false,
				});
				if (typeof created.id !== 'string' || typeof created.signing_secret !== 'string') {
					throw new NodeOperationError(this.getNode(), 'MeridianHub did not return a webhook subscription');
				}
				const data = this.getWorkflowStaticData('node');
				data.webhookId = created.id;
				data.signingSecret = created.signing_secret;
				return true;
			},
			async delete(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node');
				if (typeof data.webhookId === 'string') {
					try {
						await api.call(this, 'DELETE', `/webhooks/${encodeURIComponent(data.webhookId)}`);
					} catch (error) {
						// Already removed in MeridianHub (or unreachable); forget it here so activation can recreate it.
						this.logger.warn('MeridianHub webhook subscription could not be deleted', { error: (error as Error).message });
					}
				}
				delete data.webhookId;
				delete data.signingSecret;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const request = this.getRequestObject() as unknown as { rawBody?: Buffer; body: IDataObject };
		const secret = this.getWorkflowStaticData('node').signingSecret as string | undefined;
		const raw = request.rawBody ? request.rawBody.toString('utf8') : JSON.stringify(request.body);
		const signature = this.getHeaderData()['meridianhub-signature'] as string | undefined;
		if (!secret || !verifyMeridianHubSignature(secret, raw, signature)) {
			const response = this.getResponseObject();
			response.status(401).json({ error: 'invalid signature' });
			return { noWebhookResponse: true };
		}
		return { workflowData: [this.helpers.returnJsonArray(request.body)] };
	}
}
