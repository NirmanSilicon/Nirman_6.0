
import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';

import { analyzeRisk as analyzeRiskApi } from '../services/riskService';

export default function RiskResultScreen({ navigation, route }) {
  const {
    transactionId = null,
    upiId = 'demo@upi',
    receiverName = 'Demo Store',
    amount = 2500,
  } = route.params || {};

  const [risk, setRisk] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);

  // Fetch risk analysis from backend
  const fetchRiskAnalysis = async () => {
    setLoading(true);
    setError('');
    setRisk(null);
    setAcknowledged(false);

    try {
      const result = await analyzeRiskApi({
        transactionId,
        upiId,
        receiverName,
        amount,
      });

      if (!result.success) {
        setError(result.message || 'Unable to analyze transaction.');
        return;
      }

      // Validate backend response
      if (
        typeof result.riskScore !== 'number' ||
        result.riskScore < 0 ||
        result.riskScore > 100 ||
        !['LOW', 'CAUTION', 'HIGH'].includes(result.riskLevel) ||
        !Array.isArray(result.riskReasons)
      ) {
        setError('Backend returned an invalid risk analysis response.');
        return;
      }

      setRisk({
        score: result.riskScore,
        level: result.riskLevel,
        reasons: result.riskReasons,
      });

    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRiskAnalysis();
  }, [transactionId, upiId, receiverName, amount]);

  const riskColor =
    risk?.level === 'HIGH'
      ? '#DC2626'
      : risk?.level === 'CAUTION'
      ? '#D97706'
      : '#16A34A';

  const handleContinue = () => {
    if (!risk || !acknowledged) {
      return;
    }

    navigation.navigate('Contact', {
      transactionId,
      upiId,
      receiverName,
      amount,
      riskScore: risk.score,
      riskLevel: risk.level,
      riskReasons: risk.reasons,
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar
        backgroundColor="#F8FAFC"
        barStyle="dark-content"
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />

          <Text style={styles.loadingText}>
            Analyzing transaction risk...
          </Text>
        </View>

      ) : error ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.errorTitle}>
            Risk Analysis Failed
          </Text>

          <Text style={styles.errorText}>
            {error}
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={fetchRiskAnalysis}
          >
            <Text style={styles.primaryButtonText}>
              Retry Analysis
            </Text>
          </TouchableOpacity>
        </View>

      ) : risk ? (
        <ScrollView showsVerticalScrollIndicator={false}>

          {/* HEADER */}

          <View style={styles.header}>
            <Text style={styles.heading}>
              Payment Risk Analysis
            </Text>

            <Text style={styles.subtitle}>
              Review the available risk indicators.
            </Text>
          </View>

          {/* RISK CARD */}

          <View style={styles.riskCard}>
            <Text style={styles.scoreLabel}>
              RISK SCORE
            </Text>

            <Text style={[styles.score, { color: riskColor }]}>
              {risk.score}
              <Text style={styles.outOf}> / 100</Text>
            </Text>

            <View
              style={[
                styles.riskBadge,
                { backgroundColor: riskColor },
              ]}
            >
              <Text style={styles.riskBadgeText}>
                {risk.level} RISK
              </Text>
            </View>

            <Text style={styles.scoreDescription}>
              {risk.level === 'HIGH'
                ? 'High-risk indicators detected.'
                : risk.level === 'CAUTION'
                ? 'Some warning indicators require attention.'
                : 'No major warning indicators were reported.'}
            </Text>
          </View>

          {/* TRANSACTION DETAILS */}

          <View style={styles.detailsCard}>
            <Text style={styles.sectionTitle}>
              Transaction Details
            </Text>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Receiver</Text>
              <Text style={styles.detailValue}>
                {receiverName}
              </Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>UPI ID</Text>
              <Text style={styles.detailValue}>
                {upiId}
              </Text>
            </View>

            <View style={styles.separator} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Amount</Text>
              <Text style={styles.detailValue}>
                ₹{Number(amount).toLocaleString('en-IN')}
              </Text>
            </View>
          </View>

          {/* ANALYSIS FINDINGS */}

          <View style={styles.reasonsCard}>
            <Text style={styles.sectionTitle}>
              Analysis Findings
            </Text>

            {risk.reasons.map((reason, index) => (
              <View key={index} style={styles.reasonRow}>
                <Text style={styles.reasonIcon}>
                  {risk.level === 'HIGH' ? '⚠️' : '✓'}
                </Text>

                <Text style={styles.reasonText}>
                  {reason}
                </Text>
              </View>
            ))}

            {risk.reasons.length === 0 && (
              <Text style={styles.reasonText}>
                No additional findings were provided.
              </Text>
            )}
          </View>

          {/* DISCLAIMER */}

          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerTitle}>
              Important Disclaimer
            </Text>

            <Text style={styles.disclaimerText}>
              This risk score is an automated assessment,
              not a guarantee that a transaction is safe.
              Always verify payment details independently.
            </Text>
          </View>

          {/* ACKNOWLEDGEMENT */}

          <TouchableOpacity
            style={styles.acknowledgeRow}
            onPress={() => setAcknowledged(!acknowledged)}
          >
            <View
              style={[
                styles.checkbox,
                acknowledged && styles.checkedBox,
              ]}
            >
              {acknowledged && (
                <Text style={styles.checkmark}>✓</Text>
              )}
            </View>

            <Text style={styles.acknowledgeText}>
              I have reviewed the risk information.
            </Text>
          </TouchableOpacity>

          {/* CONTINUE BUTTON */}

          <TouchableOpacity
            style={[
              styles.primaryButton,
              !acknowledged && styles.disabledButton,
            ]}
            disabled={!acknowledged}
            onPress={handleContinue}
          >
            <Text style={styles.primaryButtonText}>
              Consult Trusted Contact →
            </Text>
          </TouchableOpacity>

          <Text style={styles.footer}>
            Pause. Verify. Pay with Confidence.
          </Text>

        </ScrollView>
      ) : null}
    </View>
  );
}

// STYLES

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  loadingText: {
    marginTop: 15,
    fontSize: 15,
    color: '#64748B',
  },

  errorTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#DC2626',
    marginBottom: 12,
  },

  errorText: {
    color: '#64748B',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 21,
  },

  header: {
    padding: 22,
  },

  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#0F172A',
  },

  subtitle: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 7,
  },

  riskCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 3,
  },

  scoreLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: 'bold',
    letterSpacing: 1,
  },

  score: {
    fontSize: 58,
    fontWeight: 'bold',
    marginTop: 12,
  },

  outOf: {
    fontSize: 20,
    color: '#94A3B8',
  },

  riskBadge: {
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 20,
    marginTop: 12,
  },

  riskBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  scoreDescription: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 15,
  },

  detailsCard: {
    backgroundColor: '#FFFFFF',
    margin: 18,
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

  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
    gap: 10,
  },

  detailLabel: {
    fontSize: 13,
    color: '#64748B',
  },

  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    flexShrink: 1,
    textAlign: 'right',
  },

  separator: {
    height: 1,
    backgroundColor: '#E2E8F0',
  },

  reasonsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    padding: 20,
    borderRadius: 18,
  },

  reasonRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 15,
  },

  reasonIcon: {
    fontSize: 17,
    marginRight: 12,
  },

  reasonText: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    lineHeight: 20,
  },

  disclaimer: {
    backgroundColor: '#FEF3C7',
    margin: 18,
    padding: 15,
    borderRadius: 13,
  },

  disclaimerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#92400E',
  },

  disclaimerText: {
    fontSize: 12,
    color: '#92400E',
    marginTop: 6,
    lineHeight: 19,
  },

  acknowledgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 5,
  },

  checkbox: {
    width: 23,
    height: 23,
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderRadius: 5,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  checkedBox: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  checkmark: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  primaryButton: {
    backgroundColor: '#2563EB',
    margin: 18,
    padding: 17,
    borderRadius: 13,
    alignItems: 'center',
  },

  disabledButton: {
    backgroundColor: '#94A3B8',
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
  },
});


