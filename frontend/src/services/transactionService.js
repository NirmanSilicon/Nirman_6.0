
import { apiGet, apiPost } from './api';

// Submit transaction details to backend
export async function createTransaction(transactionData) {
  try {
    const response = await apiPost('/api/transaction', {
      upiId: transactionData.upiId,
      receiverName: transactionData.receiverName,
      amount: Number(transactionData.amount),
    });

    return {
      success: true,
      transactionId: response.transactionId,
      message: response.message || 'Transaction submitted successfully.',
    };

  } catch (error) {
    console.error('Transaction API Error:', error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}

// Retrieve transaction details using transaction ID
export async function getTransaction(transactionId) {
  try {
    const response = await apiGet(
      `/api/transaction/${encodeURIComponent(transactionId)}`
    );

    return {
      success: true,
      transaction: response,
    };

  } catch (error) {
    console.error('Get Transaction Error:', error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}
