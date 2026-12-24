import { USE_MOCK_API } from '../config/env';
import type { EstimateRequest } from '../types/order.types';
import type { MessageResponse } from '../types/api.types';
import { restEstimateRequest } from './api/restEstimateRequest';
import { mockEstimateRequest } from './mock/mockEstimateRequest';

export interface EstimateRequestService {
  submit(data: EstimateRequest, attachment?: File): Promise<MessageResponse>;
  demoNotice?: string;
}

export const estimateRequestService: EstimateRequestService = USE_MOCK_API
  ? mockEstimateRequest
  : restEstimateRequest;
