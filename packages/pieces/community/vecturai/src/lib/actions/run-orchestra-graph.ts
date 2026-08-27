import { createAction, Property } from '@activepieces/pieces-framework';
import { HttpMethod } from '@activepieces/pieces-common';
import { vecturaiAuth } from '../auth';
import { vecturaiApiCall, VecturaiRun, VecturaiThread } from '../common/client';
import { runOrchestraGraphActionOutputSchema } from '../output-schemas';

const POLL_INTERVAL_MS = 2000;
const MAX_WAIT_MS = 570_000;
const TERMINAL_STATUSES = new Set(['success', 'error', 'timeout', 'interrupted']);
const FAILURE_STATUSES = new Set(['error', 'timeout']);

export const runOrchestraGraph = createAction({
  auth: vecturaiAuth,
  name: 'run_orchestra_graph',
  displayName: 'Query VecturAI',
  description:
    'Sends a message to a VecturAI Orchestra assistant and waits for the run to genuinely finish (polling until a terminal status), returning its final output.',
  classification: 'WRITE',
  audience: 'both',
  aiMetadata: {
    description:
      "Runs the VecturAI Orchestra agent graph with a user message and polls until the run reaches a terminal status (success/error/timeout/interrupted) before returning the graph's final output. Starts a new thread automatically when no thread_id is given, or continues an existing conversation when one is. Fails the step if the run errors, backend-times-out, or doesn't reach a terminal status within the poll budget - it never silently returns a partial/in-progress result. Not idempotent: each call advances the conversation, so retries can duplicate turns.",
    idempotent: false,
  },
  outputSchema: runOrchestraGraphActionOutputSchema,
  props: {
    workspace_id: Property.ShortText({
      displayName: 'Workspace ID',
      description:
        'Workspace to scope this run to. Leave blank to use no workspace scope.',
      required: false,
    }),
    thread_id: Property.ShortText({
      displayName: 'Thread ID',
      description:
        'Existing conversation thread to continue. Leave blank to start a new conversation (a new thread is created automatically).',
      required: false,
    }),
    message: Property.LongText({
      displayName: 'Message',
      description: 'The human message to send to the assistant.',
      required: true,
    }),
    assistant_id: Property.ShortText({
      displayName: 'Assistant ID',
      description: 'The assistant/graph to run.',
      required: false,
      defaultValue: 'orchestra',
    }),
  },
  async run(context) {
    const { workspace_id, thread_id, message, assistant_id } =
      context.propsValue;
    const accessToken = context.auth.access_token;

    let resolvedThreadId = thread_id;
    if (!resolvedThreadId) {
      const threadResponse = await vecturaiApiCall<VecturaiThread>({
        accessToken,
        method: HttpMethod.POST,
        path: '/threads',
        body: {
          metadata: workspace_id ? { workspace_id } : {},
        },
      });
      resolvedThreadId = threadResponse.body.thread_id;
    }

    const createResponse = await vecturaiApiCall<VecturaiRun>({
      accessToken,
      method: HttpMethod.POST,
      path: `/threads/${resolvedThreadId}/runs`,
      body: {
        assistant_id: assistant_id || 'orchestra',
        input: {
          messages: [{ role: 'user', content: message }],
        },
      },
    });

    const runId = createResponse.body.run_id;
    let run = createResponse.body;
    const deadline = Date.now() + MAX_WAIT_MS;

    while (!TERMINAL_STATUSES.has(run.status)) {
      if (Date.now() >= deadline) {
        throw new Error(
          `VecturAI run ${runId} did not reach a terminal status within ${
            MAX_WAIT_MS / 1000
          }s (last status: "${run.status}").`
        );
      }
      await sleep(POLL_INTERVAL_MS);
      const pollResponse = await vecturaiApiCall<VecturaiRun>({
        accessToken,
        method: HttpMethod.GET,
        path: `/threads/${resolvedThreadId}/runs/${runId}`,
      });
      run = pollResponse.body;
    }

    if (FAILURE_STATUSES.has(run.status)) {
      throw new Error(
        run.error_message ||
          `VecturAI run ${runId} ended with status "${run.status}".`
      );
    }

    return {
      thread_id: resolvedThreadId,
      run_id: runId,
      status: run.status,
      run_output: run.output,
      final_message: extractFinalMessage(run.output),
    };
  },
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractFinalMessage(runOutput: unknown): unknown {
  if (typeof runOutput !== 'object' || runOutput === null) {
    return null;
  }
  const messages = (runOutput as Record<string, unknown>)['messages'];
  if (!Array.isArray(messages)) {
    return null;
  }
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (typeof message !== 'object' || message === null) {
      continue;
    }
    const record = message as Record<string, unknown>;
    const role = record['role'];
    const type = record['type'];
    const isAssistantMessage =
      role === 'assistant' ||
      role === 'ai' ||
      type === 'assistant' ||
      type === 'ai';
    if (isAssistantMessage) {
      return record['content'] ?? null;
    }
  }
  return null;
}
