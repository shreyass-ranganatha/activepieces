import { createCustomApiCallAction } from '@activepieces/pieces-common';
import { createPiece, PieceCategory } from '@activepieces/pieces-framework';
import { vecturaiAuth } from './lib/auth';
import { vecturaiApiBaseUrl } from './lib/common/client';
import { runOrchestraGraph } from './lib/actions/run-orchestra-graph';
import { createThread } from './lib/actions/create-thread';
import { createWorkspace } from './lib/actions/create-workspace';
import { workspaceCreated } from './lib/triggers/workspace-created';
import { threadCreated } from './lib/triggers/thread-created';
import { artifactGenerated } from './lib/triggers/artifact-generated';

export const vecturai = createPiece({
    displayName: 'VecturAI',
    description: 'Run VecturAI Orchestra agent graphs and manage workspaces and threads.',
    minimumSupportedRelease: '0.36.1',
    logoUrl: 'https://vecturai.com/vecturai.svg',
    authors: ['vecturai'],
    categories: [PieceCategory.ARTIFICIAL_INTELLIGENCE],
    auth: vecturaiAuth,
    actions: [
        runOrchestraGraph,
        createThread,
        createWorkspace,
        createCustomApiCallAction({
            baseUrl: () => vecturaiApiBaseUrl,
            auth: vecturaiAuth,
            authMapping: async (auth) => ({
                Authorization: `Bearer ${auth.access_token}`,
            }),
        }),
    ],
    triggers: [workspaceCreated, threadCreated, artifactGenerated],
});
