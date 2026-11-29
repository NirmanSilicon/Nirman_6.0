

import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';

export default function HomeScreen({ navigation }) {

  return (
    <View style={styles.container}>

      <StatusBar
        backgroundColor="#F8FAFC"
        barStyle="dark-content"
      />

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* APP HEADER */}
        <View style={styles.header}>

          <View style={styles.logo}>
            <Text style={styles.logoText}>✓</Text>
          </View>

          <View>
            <Text style={styles.brandName}>
              Pause Before You Pay
            </Text>

            <Text style={styles.brandTagline}>
              Your payment safety companion
            </Text>
          </View>

        </View>

        {/* WELCOME SECTION */}
        <View style={styles.welcomeSection}>

          <Text style={styles.welcomeTitle}>
            Think Before{'\n'}You Transfer.
          </Text>

          <Text style={styles.welcomeDescription}>
            Check suspicious payment details and
            consult someone you trust before
            making a payment.
          </Text>

        </View>

        {/* PAYMENT CARD */}
        <View style={styles.mainCard}>

          <Text style={styles.cardTitle}>
            Ready to make a payment?
          </Text>

          <Text style={styles.cardDescription}>
            Take a moment to verify your payment details.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => navigation.navigate('Payment')}
          >
            <Text style={styles.primaryButtonText}>
              Start Payment →
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => navigation.navigate('QRScanner')}
          >
            <Text style={styles.secondaryButtonText}>
              ▦  Scan QR Code
            </Text>
          </TouchableOpacity>

        </View>

        {/* SAFETY SECTION */}
        <View style={styles.safetySection}>

          <Text style={styles.sectionTitle}>
            Stay Protected
          </Text>

          <View style={styles.safetyCard}>
            <Text style={styles.safetyIcon}>🛡️</Text>

            <View style={styles.safetyContent}>
              <Text style={styles.safetyTitle}>
                Verify Before Paying
              </Text>

              <Text style={styles.safetyDescription}>
                Review receiver details and potential risk indicators.
              </Text>
            </View>
          </View>

          <View style={styles.safetyCard}>
            <Text style={styles.safetyIcon}>👥</Text>

            <View style={styles.safetyContent}>
              <Text style={styles.safetyTitle}>
                Trusted Contact Support
              </Text>

              <Text style={styles.safetyDescription}>
                Ask someone you trust to review a transaction.
              </Text>
            </View>
          </View>

          <View style={styles.safetyCard}>
            <Text style={styles.safetyIcon}>🔒</Text>

            <View style={styles.safetyContent}>
              <Text style={styles.safetyTitle}>
                Make Informed Decisions
              </Text>

              <Text style={styles.safetyDescription}>
                Understand available risk information before paying.
              </Text>
            </View>
          </View>

        </View>

        {/* FOOTER */}
        <Text style={styles.footer}>
          Pause. Verify. Pay with Confidence.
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 20,
    paddingBottom: 15,
  },

  logo: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#2563EB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  logoText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
  },

  brandName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0F172A',
  },

  brandTagline: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
  },

  welcomeSection: {
    paddingHorizontal: 24,
    marginTop: 30,
    marginBottom: 25,
  },

  welcomeTitle: {
    fontSize: 35,
    fontWeight: 'bold',
    color: '#0F172A',
    lineHeight: 43,
  },

  welcomeDescription: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 22,
    marginTop: 12,
  },

  mainCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    padding: 22,
    borderRadius: 22,
    elevation: 4,
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#0F172A',
  },

  cardDescription: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 7,
    marginBottom: 22,
  },

  primaryButton: {
    backgroundColor: '#2563EB',
    padding: 17,
    borderRadius: 13,
    alignItems: 'center',
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: '#2563EB',
    padding: 16,
    borderRadius: 13,
    marginTop: 12,
    alignItems: 'center',
  },

  secondaryButtonText: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
  },

  safetySection: {
    marginHorizontal: 22,
    marginTop: 30,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 15,
  },

  safetyCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  safetyIcon: {
    fontSize: 27,
    marginRight: 15,
  },

  safetyContent: {
    flex: 1,
  },

  safetyTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F172A',
  },

  safetyDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
    lineHeight: 18,
  },

  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 30,
  },

});
