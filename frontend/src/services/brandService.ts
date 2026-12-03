import { env } from '../config/env';
import { brandProjectsApi } from './api/brandProjectsApi';
import { mockBrandService } from './mock/mockBrandService';

export const brandService = env.useMockApi ? mockBrandService : brandProjectsApi;
export { ApiError } from './api/client';
