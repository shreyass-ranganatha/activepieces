import { createTrigger, TriggerStrategy } from '@activepieces/pieces-framework';
import { vecturaiAuth } from '../auth';
import { vecturaiCommon } from '../common/client';
import { workspaceCreatedTriggerOutputSchema } from '../output-schemas';

const STORE_KEY = 'vecturai_workspace_created_subscription';

const sampleEvent = {
  event_id: '0190f1b0-1234-7abc-9def-0123456789ab',
  event_type: 'workspace.workspace.created',
  source: 'vecturai.api',
  spec_version: '1.0',
  schema_version: 1,
  occurred_at: '2026-08-26T09:00:00Z',
  tenant_id: '0190f1b0-aaaa-7abc-9def-0123456789ab',
  actor_user_id: '0190f1b0-bbbb-7abc-9def-0123456789ab',
  attributes: { workspace_name: 'Q3 Planning' },
  actor_email: 'alice@example.com',
  actor_kind: 'customer',
  resource_type: 'workspace',
  resource_id: '0190f1b0-cccc-7abc-9def-0123456789ab',
  status: 'success',
  ip_address: null,
  user_agent: null,
};

export const workspaceCreated = createTrigger({
  auth: vecturaiAuth,
  name: 'workspace_created',
  displayName: 'Workspace Created',
  description:
    'Triggers when a new workspace is created anywhere in your VecturAI tenant.',
  classification: 'READ',
  aiMetadata: {
    description:
      "Fires once per workspace created anywhere in the API key's tenant (event_type workspace.workspace.created). The new workspace's id is resource_id and its name is attributes.workspace_name, not a top-level name field.",
  },
  props: {},
  sampleData: sampleEvent,
  outputSchema: workspaceCreatedTriggerOutputSchema,
  type: TriggerStrategy.WEBHOOK,
  async onEnable(context) {
    const subscription = await vecturaiCommon.registerWebhook({
      eventType: 'workspace.workspace.created',
      targetUrl: context.webhookUrl,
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
