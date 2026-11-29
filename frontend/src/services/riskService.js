
import { apiPost } from './api';

export async function analyzeRisk(transactionData) {
  try {
    const response = await apiPost('/api/analyze', {
      transactionId: transactionData.transactionId,
      upiId: transactionData.upiId,
      receiverName: transactionData.receiverName,
      amount: Number(transactionData.amount),
    });

    return {
      success: true,
      riskScore: response.riskScore,
      riskLevel: response.riskLevel,
      riskReasons: response.riskReasons || [],
    };

  } catch (error) {
    console.error('Risk Analysis Error:', error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}

