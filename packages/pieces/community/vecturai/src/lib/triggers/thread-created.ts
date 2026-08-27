import { createTrigger, Property, TriggerStrategy } from '@activepieces/pieces-framework';
import { vecturaiAuth } from '../auth';
import { vecturaiCommon } from '../common/client';
import { threadCreatedTriggerOutputSchema } from '../output-schemas';

const STORE_KEY = 'vecturai_thread_created_subscription';

const sampleEvent = {
    event_id: '0190f1b0-dddd-7abc-9def-0123456789ab',
    event_type: 'activity.thread.created',
    source: 'vecturai.server',
    spec_version: '1.0',
    schema_version: 1,
    occurred_at: '2026-08-26T09:05:00Z',
    tenant_id: '0190f1b0-aaaa-7abc-9def-0123456789ab',
    actor_user_id: '0190f1b0-bbbb-7abc-9def-0123456789ab',
    attributes: { target_resource_name: 'New chat' },
    workspace_id: '0190f1b0-cccc-7abc-9def-0123456789ab',
    thread_id: '0190f1b0-eeee-7abc-9def-0123456789ab',
    source_channel: 'web',
    actor_email: 'alice@example.com',
    actor_kind: 'customer',
    resource_type: 'thread',
    resource_id: '0190f1b0-eeee-7abc-9def-0123456789ab',
};

export const threadCreated = createTrigger({
    auth: vecturaiAuth,
    name: 'thread_created',
    displayName: 'Thread Created',
    description:
        'Triggers when a new thread is created, including when a thread is forked (the backend treats a fork as a thread-creation event too).',
    classification: 'READ',
    aiMetadata: {
        description:
            'Fires once per thread created, including forks of an existing thread (event_type activity.thread.created). attributes.target_resource_name only carries a value when the thread was given an explicit name at creation, and workspace_id can be null for a workspace-less thread.',
    },
    props: {
        workspace_id: Property.ShortText({
            displayName: 'Workspace ID',
            description:
                'Only fire for threads in this workspace. Leave blank to fire for threads in any workspace.',
            required: false,
        }),
    },
    sampleData: sampleEvent,
    outputSchema: threadCreatedTriggerOutputSchema,
    type: TriggerStrategy.WEBHOOK,
    async onEnable(context) {
        const subscription = await vecturaiCommon.registerWebhook({
            eventType: 'activity.thread.created',
            targetUrl: context.webhookUrl,
            workspaceId: context.propsValue.workspace_id,
            accessToken: context.auth.access_token,
        });
        await context.store.put<{ subscriptionId: string }>(STORE_KEY, {
            subscriptionId: subscription.id,
        });
    },
    async onDisable(context) {
        const stored = await context.store.get<{ subscriptionId: string }>(
            STORE_KEY
        );
        if (stored) {
            await vecturaiCommon.unregisterWebhook(
                stored.subscriptionId,
                context.auth.access_token
            );
        }
    },
    async test() {
        return [sampleEvent];
    },
    async run(context) {
        const body = context.payload.body as { data: unknown };
        return [body.data];
    },
});
