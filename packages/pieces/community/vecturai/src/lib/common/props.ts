import { Property } from '@activepieces/pieces-framework';
import { vecturaiAuth } from '../auth';
import { vecturaiCommon } from './client';

export const workspaceIdDropdown = ({
  required = false,
  description = 'The VecturAI workspace to use.',
}: {
  required?: boolean;
  description?: string;
} = {}) =>
  Property.Dropdown({
    displayName: 'Workspace',
    description,
    auth: vecturaiAuth,
    required,
    refreshers: [],
    options: async ({ auth }) => {
      if (!auth) {
        return {
          disabled: true,
          options: [],
          placeholder: 'Please connect your VecturAI account first',
        };
      }
      try {
        const workspaces = await vecturaiCommon.listWorkspaces(auth.access_token);
        return {
          disabled: false,
          options: workspaces.map((workspace) => ({
            label: workspace.name,
            value: workspace.id,
          })),
        };
      } catch (e) {
        return {
          disabled: true,
          options: [],
          placeholder: 'Failed to load workspaces. Check your VecturAI connection.',
        };
      }
    },
  });
