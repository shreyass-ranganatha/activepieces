import { OutputSchema } from '@activepieces/pieces-framework';

const domainEventBaseFields: OutputSchema['fields'] = [
  { key: 'event_id', label: 'Event ID' },
  { key: 'event_type', label: 'Event Type' },
  { key: 'source', label: 'Source' },
  { key: 'occurred_at', label: 'Occurred At', format: 'datetime' },
  { key: 'tenant_id', label: 'Tenant ID' },
  { key: 'actor_user_id', label: 'Actor User ID' },
  { key: 'actor_email', label: 'Actor Email', format: 'email' },
  { key: 'actor_kind', label: 'Actor Kind' },
  { key: 'resource_type', label: 'Resource Type' },
  { key: 'resource_id', label: 'Resource ID' },
];

export const runOrchestraGraphActionOutputSchema: OutputSchema = {
  fields: [
    { key: 'thread_id', label: 'Thread ID' },
    { key: 'run_id', label: 'Run ID' },
    { key: 'status', label: 'Status' },
    { key: 'final_message', label: 'Final Message' },
    { key: 'run_output', label: 'Full Run Output' },
  ],
};

export const runTaskThreadActionOutputSchema: OutputSchema = {
  fields: [
    { key: 'thread_id', label: 'Thread ID' },
    { key: 'created', label: 'Thread Created', format: 'boolean' },
    { key: 'run_id', label: 'Run ID' },
    { key: 'status', label: 'Status' },
    { key: 'final_message', label: 'Final Message' },
    { key: 'run_output', label: 'Full Run Output' },
  ],
};

export const createThreadActionOutputSchema: OutputSchema = {
  fields: [
    { key: 'thread_id', label: 'Thread ID' },
    { key: 'status', label: 'Status' },
    {
      key: 'metadata', label: 'Metadata',
      children: [
        { key: 'name', label: 'Thread Name' },
        { key: 'description', label: 'Description' },
        { key: 'workspace_id', label: 'Workspace ID' },
        { key: 'owner', label: 'Owner User ID' },
        { key: 'graph_id', label: 'Graph ID' },
        { key: 'assistant_id', label: 'Assistant ID' },
      ],
    },
    { key: 'user_id', label: 'Owner User ID' },
    { key: 'created_at', label: 'Created At', format: 'datetime' },
    { key: 'updated_at', label: 'Updated At', format: 'datetime' },
  ],
};

export const createWorkspaceActionOutputSchema: OutputSchema = {
  fields: [
    { key: 'id', label: 'Workspace ID' },
    { key: 'name', label: 'Name' },
    { key: 'description', label: 'Description' },
    { key: 'status', label: 'Status' },
    { key: 'is_default', label: 'Is Default', format: 'boolean' },
    { key: 'user_id', label: 'Owner User ID' },
    { key: 'created_at', label: 'Created At', format: 'datetime' },
    { key: 'updated_at', label: 'Updated At', format: 'datetime' },
    { key: 'participant_count', label: 'Participant Count', format: 'number' },
    { key: 'is_owner', label: 'Is Owner', format: 'boolean' },
    { key: 'rfps_count', label: 'RFPs Count', format: 'number' },
    { key: 'threads_count', label: 'Threads Count', format: 'number' },
    { key: 'shareable_domains', label: 'Shareable Domains' },
    { key: 'is_bot_integration', label: 'Is Bot Integration', format: 'boolean' },
    { key: 'metadata_json', label: 'Metadata', dynamicKey: true },
  ],
};

export const workspaceCreatedTriggerOutputSchema: OutputSchema = {
  fields: [
    ...domainEventBaseFields,
    {
      key: 'attributes', label: 'Attributes',
      children: [
        { key: 'workspace_name', label: 'Workspace Name' },
      ],
    },
    { key: 'status', label: 'Status' },
  ],
};

export const threadCreatedTriggerOutputSchema: OutputSchema = {
  fields: [
    ...domainEventBaseFields,
    { key: 'workspace_id', label: 'Workspace ID' },
    { key: 'thread_id', label: 'Thread ID' },
    { key: 'source_channel', label: 'Source Channel' },
    {
      key: 'attributes', label: 'Attributes',
      children: [
        { key: 'target_resource_name', label: 'Thread Name' },
      ],
    },
  ],
};

export const artifactGeneratedTriggerOutputSchema: OutputSchema = {
  fields: [
    ...domainEventBaseFields,
    { key: 'workspace_id', label: 'Workspace ID' },
    { key: 'thread_id', label: 'Thread ID' },
    { key: 'source_channel', label: 'Source Channel' },
    {
      key: 'attributes', label: 'Attributes',
      children: [
        { key: 'run_id', label: 'Run ID' },
        { key: 'title', label: 'Artifact Title' },
      ],
    },
  ],
};
