import { pollingHelper } from '@activepieces/pieces-common';
import { TriggerStrategy, createTrigger } from '@activepieces/pieces-framework';
import { createParentAttachmentPolling } from '../common/attachment-polling';
import { salesforceAuth } from '../..';

export const newOpportunityAttachment = createTrigger({
    auth: salesforceAuth,
    name: 'new_opportunity_attachment',
    displayName: 'New Opportunity Attachment',
    description: 'Fires when a new Attachment or File is added to any Opportunity record.',
    aiMetadata: {
        description: 'Fires when an attachment is added to any Opportunity in Salesforce, covering both classic Attachments and modern Files (ContentDocumentLink) linked to recently modified Opportunities. Each event represents one attachment and includes an attachment_type field of either "Classic" or "File", and a ParentId/LinkedEntityId pointing at the Opportunity. Detected by polling for records modified since the last poll.',
    },
    props: {},
    sampleData: {
        "Id": "00P7Q000002XyA4UAK",
        "ParentId": "0067Q000006g75iQAA",
        "Name": "sample_attachment.txt",
        "ContentType": "text/plain",
        "CreatedDate": "2025-10-10T12:00:00.000Z",
        "attachment_type": "Classic"
    },
    type: TriggerStrategy.POLLING,
    async test(ctx) {
        return await pollingHelper.test(polling, ctx);
    },
    async onEnable(ctx) {
        await pollingHelper.onEnable(polling, ctx);
    },
    async onDisable(ctx) {
        await pollingHelper.onDisable(polling, ctx);
    },
    async run(ctx) {
        return await pollingHelper.poll(polling, ctx);
    },
});

const polling = createParentAttachmentPolling('Opportunity');
