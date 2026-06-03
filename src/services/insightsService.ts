import { apiClient } from '../lib/api';
import type { AnalyticsData } from '../types/analytics';

export const insightsService = {
  async getAnalytics(): Promise<AnalyticsData> {
    const { data } = await apiClient.get<AnalyticsData>('/analytics');
    return data;
  }
};
