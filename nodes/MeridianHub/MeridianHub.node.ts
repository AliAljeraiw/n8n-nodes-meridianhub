import type { INodeType, INodeTypeDescription } from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';

/**
 * MeridianHub actions over the public REST API (/api/v1). Every write carries an
 * Idempotency-Key built from the execution and item, so a retried workflow never
 * creates a duplicate. Nothing here sends a message to anyone.
 */
const idempotencyKey = '={{"n8n-" + $execution.id + "-" + $itemIndex + "-" + $parameter.resource}}';

export class MeridianHub implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'MeridianHub',
		name: 'meridianHub',
		icon: { light: 'file:meridianhub.svg', dark: 'file:meridianhub.svg' },
		group: ['output'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Create leads, contacts and follow-ups in MeridianHub, the real estate CRM',
		defaults: { name: 'MeridianHub' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'meridianHubApi', required: true }],
		requestDefaults: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}/api/v1',
			headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Contact', value: 'contact' },
					{ name: 'Follow-Up', value: 'followUp' },
					{ name: 'Lead', value: 'lead' },
				],
				default: 'lead',
			},

			// Lead
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['lead'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Create a lead',
						description: 'Send a lead into the MeridianHub Lead Inbox (duplicate-safe). Give at least a name, email or phone.',
						routing: {
							request: {
								method: 'POST',
								url: '/leads',
								headers: { 'Idempotency-Key': idempotencyKey },
							},
						},
					},
				],
				default: 'create',
			},
			{
				displayName: 'Lead Details',
				name: 'leadFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['lead'], operation: ['create'] } },
				options: [
					{
						displayName: 'Email',
						name: 'email',
						type: 'string',
						placeholder: 'name@email.com',
						default: '',
						routing: { send: { type: 'body', property: 'email' } },
					},
					{
						displayName: 'External ID',
						name: 'external_id',
						type: 'string',
						description: 'The lead ID from the source system. Prevents duplicates if the workflow runs again.',
						default: '',
						routing: { send: { type: 'body', property: 'external_id' } },
					},
					{
						displayName: 'First Name',
						name: 'first_name',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'first_name' } },
					},
					{
						displayName: 'Last Name',
						name: 'last_name',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'last_name' } },
					},
					{
						displayName: 'Message',
						name: 'message',
						type: 'string',
						typeOptions: { rows: 3 },
						default: '',
						routing: { send: { type: 'body', property: 'message' } },
					},
					{
						displayName: 'Phone',
						name: 'phone',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'phone' } },
					},
					{
						displayName: 'Property',
						name: 'property',
						type: 'string',
						description: 'Address or listing the lead asked about',
						default: '',
						routing: { send: { type: 'body', property: 'property' } },
					},
					{
						displayName: 'Source Category',
						name: 'source_type',
						type: 'options',
						options: [
							{ name: 'Facebook', value: 'facebook' },
							{ name: 'Open House', value: 'open_house' },
							{ name: 'Realtor.com', value: 'realtor' },
							{ name: 'Referral', value: 'referral' },
							{ name: 'Website', value: 'website' },
							{ name: 'Zillow', value: 'zillow' },
						],
						default: 'website',
						routing: { send: { type: 'body', property: 'source_type' } },
					},
					{
						displayName: 'Source Label',
						name: 'source',
						type: 'string',
						placeholder: 'Website contact form',
						default: '',
						routing: { send: { type: 'body', property: 'source' } },
					},
				],
			},

			// Contact
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['contact'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Create a contact',
						description: 'Add a contact to the MeridianHub CRM',
						routing: {
							request: {
								method: 'POST',
								url: '/contacts',
								headers: { 'Idempotency-Key': idempotencyKey },
							},
						},
					},
					{
						name: 'Search',
						value: 'search',
						action: 'Search contacts',
						description: 'Find contacts by name or email',
						routing: {
							request: { method: 'GET', url: '/contacts' },
							output: { postReceive: [{ type: 'rootProperty', properties: { property: 'data' } }] },
						},
					},
				],
				default: 'create',
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				required: true,
				default: '',
				displayOptions: { show: { resource: ['contact'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'name' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'contactFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['contact'], operation: ['create'] } },
				options: [
					{
						displayName: 'Email',
						name: 'email',
						type: 'string',
						placeholder: 'name@email.com',
						default: '',
						routing: { send: { type: 'body', property: 'email' } },
					},
					{
						displayName: 'Phone',
						name: 'phone',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'phone' } },
					},
				],
			},
			{
				displayName: 'Name or Email',
				name: 'q',
				type: 'string',
				required: true,
				default: '',
				displayOptions: { show: { resource: ['contact'], operation: ['search'] } },
				routing: { send: { type: 'query', property: 'q' } },
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 50 },
				default: 50,
				description: 'Max number of results to return',
				displayOptions: { show: { resource: ['contact'], operation: ['search'] } },
				routing: { send: { type: 'query', property: 'limit' } },
			},

			// Follow-up
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['followUp'] } },
				options: [
					{
						name: 'Create',
						value: 'create',
						action: 'Create a follow up',
						description: 'Schedule a follow-up on a lead or contact. It never contacts anyone.',
						routing: {
							request: {
								method: 'POST',
								url: '/tasks',
								headers: { 'Idempotency-Key': idempotencyKey },
							},
						},
					},
				],
				default: 'create',
			},
			{
				displayName: 'Due Date',
				name: 'due_date',
				type: 'string',
				required: true,
				placeholder: 'YYYY-MM-DD',
				default: '',
				displayOptions: { show: { resource: ['followUp'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'due_date' } },
			},
			{
				displayName: 'What To Do',
				name: 'note',
				type: 'string',
				required: true,
				default: '',
				displayOptions: { show: { resource: ['followUp'], operation: ['create'] } },
				routing: { send: { type: 'body', property: 'note' } },
			},
			{
				displayName: 'Additional Fields',
				name: 'followUpFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: { show: { resource: ['followUp'], operation: ['create'] } },
				options: [
					{
						displayName: 'Contact ID',
						name: 'contact_id',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'contact_id' } },
					},
					{
						displayName: 'Lead ID',
						name: 'lead_id',
						type: 'string',
						default: '',
						routing: { send: { type: 'body', property: 'lead_id' } },
					},
					{
						displayName: 'Time Zone',
						name: 'time_zone',
						type: 'string',
						default: 'America/Denver',
						description: 'IANA time zone for the due date, for example America/New_York',
						routing: { send: { type: 'body', property: 'time_zone' } },
					},
				],
			},
		],
	};
}
