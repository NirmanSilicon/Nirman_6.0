
import React, { useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { createTransaction } from '../services/transactionService';

export default function TransactionScreen({ navigation, route }) {
  const {
    upiId = '',
    receiverName = '',
    amount = 0,
  } = route.params || {};

  const [confirmedAmount, setConfirmedAmount] = useState(
    amount > 0 ? String(amount) : ''
  );

  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    const numericAmount = Number(confirmedAmount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid payment amount.');
      return;
    }

    if (numericAmount > 10000000) {
      Alert.alert('Invalid Amount', 'Amount exceeds the demo limit.');
      return;
    }

    if (!upiId.trim()) {
      Alert.alert('Invalid UPI ID', 'Receiver UPI ID is missing.');
      return;
    }

    setLoading(true);

    try {
      const result = await createTransaction({
        upiId,
        receiverName,
        amount: numericAmount,
      });

      if (!result.success) {
        Alert.alert(
          'Transaction Submission Failed',
          result.message || 'Unable to submit transaction.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Retry', onPress: handleAnalyze },
          ]
        );
        return;
      }

      navigation.navigate('RiskResult', {
        upiId,
        receiverName,
        amount: numericAmount,
        transactionId: result.transactionId,
      });

    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="#F8FAFC"
        barStyle="dark-content"
      />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.heading}>
            Review Transaction
          </Text>

          <Text style={styles.subtitle}>
            Check the recipient and payment details carefully.
          </Text>
        </View>

        <View style={styles.amountCard}>
          <Text style={styles.amountLabel}>
            PAYMENT AMOUNT
          </Text>

          <View style={styles.amountInputContainer}>
            <Text style={styles.rupee}>₹</Text>

            <TextInput
              style={styles.amountInput}
              value={confirmedAmount}
              onChangeText={(value) => {
                if (/^\d*\.?\d{0,2}$/.test(value)) {
                  setConfirmedAmount(value);
                }
              }}
              keyboardType="decimal-pad"
              placeholder="Enter amount"
              placeholderTextColor="#94A3B8"
              editable={!loading}
            />
          </View>

          <Text style={styles.amountNote}>
            Confirm the amount before proceeding.
          </Text>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>
            Receiver Details
          </Text>

          <View style={styles.receiverIcon}>
            <Text style={styles.receiverIconText}>
              {receiverName
                ? receiverName.charAt(0).toUpperCase()
                : '?'}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Receiver Name</Text>
            <Text style={styles.detailValue}>
              {receiverName || 'Not available'}
            </Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>UPI ID</Text>
            <Text style={styles.detailValue}>
              {upiId || 'Not available'}
            </Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment Method</Text>
            <Text style={styles.detailValue}>UPI</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Verification Status</Text>
            <Text style={styles.pendingText}>
              Pending Analysis
            </Text>
          </View>
        </View>

        <View style={styles.warningCard}>
          <Text style={styles.warningIcon}>⚠️</Text>

          <View style={styles.warningContent}>
            <Text style={styles.warningTitle}>
              Important Safety Reminder
            </Text>

            <Text style={styles.warningDescription}>
              Verify the receiver details carefully.
              UPI transfers may be difficult to reverse.
              Never share your UPI PIN or OTP.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.primaryButton,
            loading && styles.disabledButton,
          ]}
          onPress={handleAnalyze}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              Analyze Transaction →
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>
          No payment will be initiated by this demo.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 25,
    paddingBottom: 20,
  },

  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#0F172A',
  },

  subtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 8,
    lineHeight: 20,
  },

  amountCard: {
    backgroundColor: '#0F172A',
    marginHorizontal: 18,
    padding: 23,
    borderRadius: 20,
    alignItems: 'center',
  },

  amountLabel: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },

  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
  },

  rupee: {
    fontSize: 35,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  amountInput: {
    fontSize: 35,
    color: '#FFFFFF',
    fontWeight: 'bold',
    minWidth: 100,
    textAlign: 'center',
  },

  amountNote: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 10,
  },

  detailsCard: {
    backgroundColor: '#FFFFFF',
    margin: 18,
    padding: 20,
    borderRadius: 18,
    elevation: 3,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 20,
  },

  receiverIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 22,
  },

  receiverIconText: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#2563EB',
  },

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 12,
  },

  detailLabel: {
    color: '#64748B',
    fontSize: 13,
    flexShrink: 1,
  },

  detailValue: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },

  separator: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },

  pendingText: {
    color: '#D97706',
    fontSize: 12,
    fontWeight: 'bold',
  },

  warningCard: {
    flexDirection: 'row',
    backgroundColor: '#FEF3C7',
    marginHorizontal: 18,
    padding: 15,
    borderRadius: 14,
  },

  warningIcon: {
    fontSize: 25,
    marginRight: 12,
  },

  warningContent: {
    flex: 1,
  },

  warningTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#92400E',
  },

  warningDescription: {
    fontSize: 12,
    color: '#92400E',
    lineHeight: 19,
    marginTop: 6,
  },

  primaryButton: {
    backgroundColor: '#2563EB',
    marginHorizontal: 18,
    marginTop: 25,
    padding: 18,
    borderRadius: 13,
    alignItems: 'center',
  },

  disabledButton: {
    backgroundColor: '#94A3B8',
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 17,
    marginBottom: 30,
  },
});

