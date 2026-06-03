import { apiClient } from '../lib/api';
import type { CustomerSummary } from '../types/customer';

export const customerService = {
  async getCustomers(): Promise<CustomerSummary[]> {
    const { data } = await apiClient.get<any>('/customers');
    return Array.isArray(data) ? data : (data?.customers || data?.data || []);
  }
};
