import { createAction, Property } from '@activepieces/pieces-framework';
import {
	AuthenticationType,
	HttpMethod,
	httpClient,
} from '@activepieces/pieces-common';
import { salesforceAuth } from '../..';
import { querySalesforceApi } from '../common';

export const downloadFile = createAction({
	auth: salesforceAuth,
	name: 'download_file',
	displayName: 'Download File',
	description:
		'Downloads the binary content of a Salesforce File (ContentDocument), given its ContentDocument Id — e.g. the "Id" field emitted by the "New or Updated File" trigger.',
	audience: 'both',
	aiMetadata: {
		description:
			'Downloads the latest version of a Salesforce File (ContentDocument) by its ContentDocument Id and returns it as a file, ready to attach to a later step. Read-only — it does not change the file or any records.',
		idempotent: true,
	},
	props: {
		content_document_id: Property.ShortText({
			displayName: 'Content Document ID',
			description:
				'The ContentDocument Id of the file to download (the "Id" field emitted by the "New or Updated File" trigger).',
			required: true,
		}),
	},
	async run(context) {
		const { content_document_id } = context.propsValue;

		const contentDocumentId = String(content_document_id);
		if (!/^[a-zA-Z0-9]{15,18}$/.test(contentDocumentId)) {
			throw new Error('Invalid Content Document ID.');
		}

		const versionResponse = await querySalesforceApi<{
			records: {
				Id: string;
				Title: string;
				FileExtension: string;
				ContentSize: number;
			}[];
		}>(
			HttpMethod.GET,
			context.auth,
			`SELECT Id, Title, FileExtension, ContentSize FROM ContentVersion WHERE ContentDocumentId = '${contentDocumentId}' AND IsLatest = true LIMIT 1`
		);

		const version = versionResponse.body.records[0];
		if (!version) {
			throw new Error(
				`No file found for Content Document ID "${contentDocumentId}".`
			);
		}

		const fileResponse = await httpClient.sendRequest<ArrayBuffer>({
			method: HttpMethod.GET,
			url: `${context.auth.data['instance_url']}/services/data/v56.0/sobjects/ContentVersion/${version.Id}/VersionData`,
			authentication: {
				type: AuthenticationType.BEARER_TOKEN,
				token: context.auth.access_token,
			},
			responseType: 'arraybuffer',
		});

		const hasExtension =
			version.FileExtension &&
			version.Title.toLowerCase().endsWith(
				`.${version.FileExtension.toLowerCase()}`
			);
		const fileName =
			!version.FileExtension || hasExtension
				? version.Title
				: `${version.Title}.${version.FileExtension}`;

		const file = await context.files.write({
			fileName,
			data: Buffer.from(fileResponse.body),
		});

		return {
			file,
			filename: fileName,
			title: version.Title,
			file_extension: version.FileExtension,
			content_size: version.ContentSize,
			content_version_id: version.Id,
			content_document_id: contentDocumentId,
		};
	},
});
