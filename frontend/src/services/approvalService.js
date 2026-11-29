
import { apiGet, apiPost } from './api';

// Create a trusted contact approval request
export async function createApprovalRequest(approvalData) {
  try {
    const response = await apiPost('/api/approval/request', {
      transactionId: approvalData.transactionId,
      contactName: approvalData.contactName,
      phone: approvalData.phone,
      upiId: approvalData.upiId,
      receiverName: approvalData.receiverName,
      amount: Number(approvalData.amount),
      riskScore: approvalData.riskScore,
      riskLevel: approvalData.riskLevel,
    });

    return {
      success: true,
      requestId: response.requestId,
      approvalUrl: response.approvalUrl,
      status: response.status || 'PENDING',
      message: response.message || 'Approval request created.',
    };

  } catch (error) {
    console.error('Approval Request Error:', error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}

// Check trusted contact approval status
export async function getApprovalStatus(requestId) {
  try {
    const response = await apiGet(
      `/api/approval/status/${encodeURIComponent(requestId)}`
    );

    return {
      success: true,
      requestId: response.requestId,
      status: response.status,
      message: response.message || '',
    };

  } catch (error) {
    console.error('Approval Status Error:', error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}

// Send trusted contact approval or rejection
export async function respondToApproval(requestId, decision) {
  try {
    if (!['APPROVED', 'REJECTED'].includes(decision)) {
      throw new Error('Invalid approval decision.');
    }

    const response = await apiPost('/api/approval/respond', {
      requestId,
      decision,
    });

    return {
      success: true,
      status: response.status,
      message: response.message || 'Response submitted.',
    };

  } catch (error) {
    console.error('Approval Response Error:', error.message);

    return {
      success: false,
      message: error.message,
    };
  }
}
