import { apiClient } from './client';
import type {
  BrandProjectDetail,
  BrandProjectSummary,
  BrandRevisionRequest,
  BrandRevisionResponse,
  BrandRunStatusResponse,
  BusinessBrief,
  CreateBrandProjectResponse,
} from '../../types/brand';

export const brandProjectsApi = {
  async listBrandProjects(): Promise<BrandProjectSummary[]> {
    const response = await apiClient.get<
      BrandProjectSummary[] | { projects: BrandProjectSummary[] }
    >('/brand-projects');
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return response.data.projects ?? [];
  },

  async createBrandProject(
    brief: BusinessBrief,
  ): Promise<CreateBrandProjectResponse> {
    const response = await apiClient.post<CreateBrandProjectResponse>(
      '/brand-projects',
      brief,
    );
    return response.data;
  },

  async getBrandRunStatus(
    projectId: string,
    runId: string,
  ): Promise<BrandRunStatusResponse> {
    const response = await apiClient.get<BrandRunStatusResponse>(
      `/brand-projects/${encodeURIComponent(projectId)}/runs/${encodeURIComponent(runId)}`,
    );
    return response.data;
  },

  async getBrandProject(projectId: string): Promise<BrandProjectDetail> {
    const response = await apiClient.get<BrandProjectDetail>(
      `/brand-projects/${encodeURIComponent(projectId)}`,
    );
    return response.data;
  },

  async createBrandRevision(
    projectId: string,
    payload: BrandRevisionRequest,
  ): Promise<BrandRevisionResponse> {
    const response = await apiClient.post<BrandRevisionResponse>(
      `/brand-projects/${encodeURIComponent(projectId)}/revisions`,
      payload,
    );
    return response.data;
  },
};
