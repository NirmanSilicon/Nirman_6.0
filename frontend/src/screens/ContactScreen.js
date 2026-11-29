
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Share,
  StatusBar,
  ActivityIndicator,
} from 'react-native';

import { createApprovalRequest } from '../services/approvalService';

export default function ContactScreen({ navigation, route }) {
  const {
    transactionId = null,
    upiId = '',
    receiverName = '',
    amount = 0,
    riskScore = 0,
    riskLevel = 'LOW',
  } = route.params || {};

  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [sending, setSending] = useState(false);

  const handleSendRequest = async () => {
    if (!contactName.trim()) {
      Alert.alert('Missing Name', 'Enter your trusted contact name.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      Alert.alert(
        'Invalid Number',
        'Enter a valid 10-digit Indian mobile number.'
      );
      return;
    }

    if (!transactionId) {
      Alert.alert(
        'Transaction Missing',
        'Transaction ID is missing. Please restart the transaction.'
      );
      return;
    }

    setSending(true);

    try {
      // Create approval request through backend
      const result = await createApprovalRequest({
        transactionId,
        contactName: contactName.trim(),
        phone,
        upiId,
        receiverName,
        amount,
        riskScore,
        riskLevel,
      });

      if (!result.success) {
        Alert.alert(
          'Request Failed',
          result.message || 'Unable to create approval request.'
        );
        return;
      }

      if (!result.requestId || !result.approvalUrl) {
        Alert.alert(
          'Invalid Server Response',
          'The backend did not return an approval request ID or link.'
        );
        return;
      }

      // Prepare sharing message using backend-generated URL
      const message =
        `Payment Approval Request\n\n` +
        `Hello ${contactName.trim()},\n` +
        `Please review this transaction before I proceed.\n\n` +
        `Receiver: ${receiverName || 'Not available'}\n` +
        `UPI ID: ${upiId}\n` +
        `Amount: ₹${Number(amount).toLocaleString('en-IN')}\n` +
        `Risk Score: ${riskScore}/100\n` +
        `Risk Level: ${riskLevel}\n\n` +
        `Review Request: ${result.approvalUrl}\n\n` +
        `Please review the details carefully.`;

      const shareResult = await Share.share({
        message,
        title: 'Trusted Contact Approval',
      });

      if (shareResult.action === Share.sharedAction) {
        navigation.navigate('ApprovalWaiting', {
          transactionId,
          requestId: result.requestId,
          approvalUrl: result.approvalUrl,
          contactName: contactName.trim(),
          phone,
          upiId,
          receiverName,
          amount,
          riskScore,
          riskLevel,
        });
      }
    } catch (error) {
      Alert.alert(
        'Sharing Error',
        error.message || 'Unable to process the approval request.'
      );
    } finally {
      setSending(false);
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
            Trusted Contact
          </Text>

          <Text style={styles.subtitle}>
            Ask someone you trust to review your transaction.
          </Text>
        </View>

        {/* CONTACT FORM */}

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>
            Contact Information
          </Text>

          <Text style={styles.label}>
            Contact Name
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Enter contact name"
            placeholderTextColor="#94A3B8"
            value={contactName}
            onChangeText={setContactName}
            editable={!sending}
          />

          <Text style={styles.label}>
            Mobile Number
          </Text>

          <TextInput
            style={styles.input}
            placeholder="10-digit mobile number"
            placeholderTextColor="#94A3B8"
            keyboardType="phone-pad"
            maxLength={10}
            value={phone}
            onChangeText={setPhone}
            editable={!sending}
          />
        </View>

        {/* TRANSACTION SUMMARY */}

        <View style={styles.transactionCard}>
          <Text style={styles.sectionTitle}>
            Transaction Summary
          </Text>

          <View style={styles.row}>
            <Text style={styles.detailLabel}>Receiver</Text>
            <Text style={styles.detailValue}>
              {receiverName || 'Not available'}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.detailLabel}>UPI ID</Text>
            <Text style={styles.detailValue}>
              {upiId}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.detailLabel}>Amount</Text>
            <Text style={styles.detailValue}>
              ₹{Number(amount).toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.detailLabel}>Risk Score</Text>
            <Text style={styles.detailValue}>
              {riskScore}/100
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.detailLabel}>Risk Level</Text>
            <Text
              style={[
                styles.detailValue,
                {
                  color:
                    riskLevel === 'HIGH'
                      ? '#DC2626'
                      : riskLevel === 'CAUTION'
                      ? '#D97706'
                      : '#16A34A',
                },
              ]}
            >
              {riskLevel}
            </Text>
          </View>
        </View>

        {/* INFORMATION */}

        <View style={styles.infoCard}>
          <Text style={styles.infoIcon}>🔐</Text>

          <Text style={styles.infoText}>
            Your trusted contact can review the transaction
            details before you decide what to do next.
          </Text>
        </View>

        {/* SHARE BUTTON */}

        <TouchableOpacity
          style={[
            styles.primaryButton,
            sending && styles.disabledButton,
          ]}
          onPress={handleSendRequest}
          disabled={sending}
        >
          {sending ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>
                Creating Request...
              </Text>
            </View>
          ) : (
            <Text style={styles.primaryButtonText}>
              Share Approval Request →
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footer}>
          Review the request carefully before proceeding with payment.
        </Text>
      </ScrollView>
    </View>
  );
}

// STYLES

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  header: {
    padding: 22,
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

  formCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    padding: 20,
    borderRadius: 18,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 15,
  },

  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginTop: 15,
    marginBottom: 8,
  },

  input: {
    height: 52,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 11,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
  },

  transactionCard: {
    backgroundColor: '#FFFFFF',
    margin: 18,
    padding: 20,
    borderRadius: 18,
    elevation: 2,
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: 10,
  },

  detailLabel: {
    color: '#64748B',
    fontSize: 13,
  },

  detailValue: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
  },

  infoCard: {
    backgroundColor: '#EFF6FF',
    marginHorizontal: 18,
    padding: 15,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
  },

  infoIcon: {
    fontSize: 25,
    marginRight: 12,
  },

  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 19,
  },

  primaryButton: {
    backgroundColor: '#2563EB',
    margin: 18,
    marginTop: 25,
    padding: 18,
    borderRadius: 13,
    alignItems: 'center',
  },

  disabledButton: {
    backgroundColor: '#94A3B8',
  },

  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },

  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 11,
    marginBottom: 30,
    paddingHorizontal: 20,
  },
});


