import axios from 'axios';
import type { Account, Payment } from './types/api';

const client = axios.create({
  baseURL: '/api'
});

export const api = {
  async listAccounts() {
    const { data } = await client.get<Account[]>('/accounts');
    return data;
  },
  async createAccount(payload: { bankName: string; accountName: string; accountNo: string }) {
    const { data } = await client.post<Account>('/accounts', payload);
    return data;
  },
  async listPayments() {
    const { data } = await client.get<Payment[]>('/payments');
    return data;
  },
  async fetchPaymentById(id: string) {
    const { data } = await client.get<Payment>(`/payments/${id}`);
    return data;
  },
  async uploadSlip(formData: FormData) {
    const { data } = await client.post<Payment>('/payments', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data;
  },
  async confirmPayment(id: string, message?: string) {
    const { data } = await client.post<Payment>(`/payments/${id}/confirm`, { message });
    return data;
  },
  async rejectPayment(id: string, reason: string) {
    const { data } = await client.post<Payment>(`/payments/${id}/reject`, { reason });
    return data;
  }
};
