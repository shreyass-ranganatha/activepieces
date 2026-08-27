import { createTrigger, Property, TriggerStrategy } from '@activepieces/pieces-framework';
import { vecturaiAuth } from '../auth';
import { vecturaiCommon } from '../common/client';
import { artifactGeneratedTriggerOutputSchema } from '../output-schemas';

const STORE_KEY = 'vecturai_artifact_generated_subscription';

const sampleEvent = {
  event_id: '0190f1b0-ffff-7abc-9def-0123456789ab',
  event_type: 'activity.artifact.generated',
  source: 'vecturai.server',
  spec_version: '1.0',
  schema_version: 1,
  occurred_at: '2026-08-26T09:10:00Z',
  tenant_id: '0190f1b0-aaaa-7abc-9def-0123456789ab',
  actor_user_id: '0190f1b0-bbbb-7abc-9def-0123456789ab',
  attributes: {
    run_id: 'd290f1ee-6c54-4b01-90e6-d701748f0851',
    title: 'Q3 Revenue Dashboard',
  },
  workspace_id: '0190f1b0-cccc-7abc-9def-0123456789ab',
  thread_id: '0190f1b0-eeee-7abc-9def-0123456789ab',
  source_channel: null,
  actor_email: 'alice@example.com',
  actor_kind: 'customer',
  resource_type: 'artifact',
  resource_id: 'artifact-abc123',
};

export const artifactGenerated = createTrigger({
  auth: vecturaiAuth,
  name: 'artifact_generated',
  displayName: 'Artifact Generated',
  description:
    'Triggers the moment an artifact starts streaming out of a run, before it is durably persisted to the artifacts table. The payload is intentionally thin (id and title only, in attributes.title) and is not the full artifact content or document — follow up with a separate read call if you need the full artifact body.',
  classification: 'READ',
  aiMetadata: {
    description:
      'Fires as soon as an artifact begins streaming out of a run (event_type activity.artifact.generated), before it is durably saved. The payload only carries the artifact id (resource_id) and title (attributes.title) - it never carries the artifact content, so do not use this trigger as a source of artifact body text.',
  },
  props: {
    workspace_id: Property.ShortText({
      displayName: 'Workspace ID',
      description:
        'Only fire for artifacts generated in this workspace. Leave blank to fire for artifacts in any workspace.',
      required: false,
    }),
  },
  sampleData: sampleEvent,
  outputSchema: artifactGeneratedTriggerOutputSchema,
  type: TriggerStrategy.WEBHOOK,
  async onEnable(context) {
    const subscription = await vecturaiCommon.registerWebhook({
      eventType: 'activity.artifact.generated',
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
