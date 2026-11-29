
import React, { useState, useEffect, useRef } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';

import { getApprovalStatus } from '../services/approvalService';

export default function ApprovalWaitingScreen({ navigation, route }) {
  const {
    transactionId = null,
    requestId = null,
    receiverName = 'Unknown',
    amount = 0,
    riskLevel = 'Pending',
  } = route.params || {};

  const [status, setStatus] = useState('PENDING');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const isChecking = useRef(false);

  // Check approval status from backend
  const checkApprovalStatus = async () => {
    if (!requestId || isChecking.current) {
      return;
    }

    if (status === 'APPROVED' || status === 'REJECTED') {
      return;
    }

    isChecking.current = true;
    setError('');

    try {
      const result = await getApprovalStatus(requestId);

      if (!result.success) {
        setError(result.message || 'Unable to check approval status.');
        return;
      }

      const newStatus = String(result.status || '').toUpperCase();

      if (!['PENDING', 'APPROVED', 'REJECTED'].includes(newStatus)) {
        setError('Backend returned an invalid approval status.');
        return;
      }

      setStatus(newStatus);

    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      isChecking.current = false;
      setLoading(false);
    }
  };

  // Automatically check every 5 seconds
  useEffect(() => {
    if (!requestId) {
      setLoading(false);
      setError('Approval request ID is missing.');
      return;
    }

    let timer;

    const pollStatus = async () => {
      await checkApprovalStatus();

      if (!['APPROVED', 'REJECTED'].includes(status)) {
        timer = setTimeout(pollStatus, 5000);
      }
    };

    pollStatus();

    return () => {
      clearTimeout(timer);
    };
  }, [requestId, status]);

  const getStatusColor = () => {
    if (status === 'APPROVED') return '#16A34A';
    if (status === 'REJECTED') return '#DC2626';
    return '#D97706';
  };

  const getStatusIcon = () => {
    if (status === 'APPROVED') return '✓';
    if (status === 'REJECTED') return '✕';
    return '⏳';
  };

  const getStatusTitle = () => {
    if (status === 'APPROVED') return 'Request Approved';
    if (status === 'REJECTED') return 'Request Rejected';
    return 'Approval Requested';
  };

  const getStatusMessage = () => {
    if (status === 'APPROVED') {
      return 'Your trusted contact has approved this request. Review the transaction details carefully before proceeding.';
    }

    if (status === 'REJECTED') {
      return 'Your trusted contact has rejected this request. Do not proceed with the payment based on this request.';
    }

    return 'Your transaction is waiting for trusted contact review.';
  };

  return (
    <View style={styles.container}>

      {/* STATUS ICON */}

      <View
        style={[
          styles.iconCircle,
          { backgroundColor: getStatusColor() + '20' },
        ]}
      >
        <Text style={[styles.icon, { color: getStatusColor() }]}>
          {getStatusIcon()}
        </Text>
      </View>

      {/* STATUS TITLE */}

      <Text style={styles.title}>
        {getStatusTitle()}
      </Text>

      <Text style={styles.subtitle}>
        {getStatusMessage()}
      </Text>

      {/* TRANSACTION DETAILS */}

      <View style={styles.card}>
        <Text style={styles.label}>Receiver</Text>
        <Text style={styles.value}>
          {receiverName}
        </Text>

        <Text style={styles.label}>Amount</Text>
        <Text style={styles.value}>
          ₹{Number(amount).toLocaleString('en-IN')}
        </Text>

        <Text style={styles.label}>Risk Level</Text>
        <Text style={styles.value}>
          {riskLevel}
        </Text>

        <Text style={styles.label}>Approval Status</Text>
        <Text
          style={[
            styles.value,
            { color: getStatusColor() },
          ]}
        >
          {status}
        </Text>

        {requestId && (
          <>
            <Text style={styles.label}>Request ID</Text>
            <Text style={styles.requestId}>
              {requestId}
            </Text>
          </>
        )}
      </View>

      {/* LOADING / ERROR MESSAGE */}

      {status === 'PENDING' && loading && (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color="#246BFD" />
          <Text style={styles.loadingText}>
            Checking approval status...
          </Text>
        </View>
      )}

      {error !== '' && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>
            {error}
          </Text>

          <TouchableOpacity
            onPress={checkApprovalStatus}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>
              Retry Status Check
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* STATUS NOTICE */}

      {status === 'PENDING' && (
        <Text style={styles.notice}>
          This screen checks the approval status periodically.
          Keep the app open while waiting for a response.
        </Text>
      )}

      {status === 'APPROVED' && (
        <Text style={styles.successNotice}>
          Approval received. Remember to verify the recipient
          and payment details independently.
        </Text>
      )}

      {status === 'REJECTED' && (
        <Text style={styles.rejectedNotice}>
          Your trusted contact rejected this request.
          Do not proceed with this payment based on this approval flow.
        </Text>
      )}

      {/* BUTTONS */}

      {status === 'PENDING' && (
        <TouchableOpacity
          style={styles.button}
          onPress={checkApprovalStatus}
        >
          <Text style={styles.buttonText}>
            Check Status Now
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => navigation.navigate('Home')}
      >
        <Text style={styles.secondaryButtonText}>
          Back to Home
        </Text>
      </TouchableOpacity>

    </View>
  );
}

// STYLES

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F8FF',
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },

  iconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },

  icon: {
    fontSize: 42,
    fontWeight: 'bold',
  },

  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#172B4D',
    marginBottom: 10,
    textAlign: 'center',
  },

  subtitle: {
    fontSize: 15,
    color: '#667085',
    textAlign: 'center',
    marginBottom: 28,
    lineHeight: 22,
  },

  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 16,
    marginBottom: 20,
    elevation: 2,
  },

  label: {
    color: '#7A8499',
    fontSize: 13,
    marginTop: 10,
  },

  value: {
    color: '#172B4D',
    fontSize: 17,
    fontWeight: '600',
    marginTop: 4,
  },

  requestId: {
    color: '#475569',
    fontSize: 12,
    marginTop: 4,
  },

  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },

  loadingText: {
    color: '#667085',
    fontSize: 13,
  },

  notice: {
    color: '#8A5A00',
    backgroundColor: '#FFF4D6',
    padding: 14,
    borderRadius: 10,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },

  successNotice: {
    color: '#166534',
    backgroundColor: '#DCFCE7',
    padding: 14,
    borderRadius: 10,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },

  rejectedNotice: {
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
    padding: 14,
    borderRadius: 10,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },

  errorCard: {
    width: '100%',
    backgroundColor: '#FEE2E2',
    padding: 14,
    borderRadius: 10,
    marginBottom: 15,
  },

  errorText: {
    color: '#991B1B',
    fontSize: 12,
    textAlign: 'center',
  },

  retryButton: {
    alignItems: 'center',
    marginTop: 10,
  },

  retryText: {
    color: '#1D4ED8',
    fontWeight: 'bold',
  },

  button: {
    backgroundColor: '#246BFD',
    padding: 16,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: '#246BFD',
    padding: 16,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },

  secondaryButtonText: {
    color: '#246BFD',
    fontWeight: 'bold',
    fontSize: 15,
  },
});
