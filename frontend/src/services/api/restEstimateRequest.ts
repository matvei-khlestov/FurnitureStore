import type { EstimateRequestService } from '../estimateRequestService';
import { isMessage } from '../validation';
import { httpRequest } from './httpClient';

export const restEstimateRequest: EstimateRequestService = {
  submit(data, attachment) {
    const body = new FormData();
    body.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }));
    if (attachment) body.append('attachments', attachment);
    return httpRequest('/estimate-requests', { method: 'POST', body, validate: isMessage });
  },
};
