
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  Alert,
} from 'react-native';

export default function PaymentScreen({ navigation }) {

  const [upiId, setUpiId] = useState('');
  const [receiverName, setReceiverName] = useState('');
  const [amount, setAmount] = useState('');

  // Validate and continue
  const handleContinue = () => {

    // Check empty UPI ID
    if (!upiId.trim()) {
      Alert.alert('Missing Details', 'Please enter the UPI ID.');
      return;
    }

    // Basic UPI format validation
    const upiPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/;

    if (!upiPattern.test(upiId.trim())) {
      Alert.alert('Invalid UPI ID', 'Please enter a valid UPI ID.');
      return;
    }

    // Check amount
    if (!amount.trim()) {
      Alert.alert('Missing Amount', 'Please enter the payment amount.');
      return;
    }

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert('Invalid Amount', 'Enter an amount greater than zero.');
      return;
    }

    if (numericAmount > 10000000) {
      Alert.alert('Invalid Amount', 'Amount exceeds the demo limit.');
      return;
    }

    // Move to transaction screen
    navigation.navigate('Transaction', {
      upiId: upiId.trim(),
      receiverName: receiverName.trim(),
      amount: numericAmount,
    });

  };

  return (

    <View style={styles.container}>

      <StatusBar
        backgroundColor="#F8FAFC"
        barStyle="dark-content"
      />

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* HEADER */}

        <View style={styles.header}>

          <Text style={styles.heading}>
            Enter Payment Details
          </Text>

          <Text style={styles.subtitle}>
            Verify the recipient before making a payment.
          </Text>

        </View>


        {/* PAYMENT FORM */}

        <View style={styles.formCard}>

          {/* UPI ID */}

          <Text style={styles.label}>
            Receiver's UPI ID *
          </Text>

          <TextInput
            style={styles.input}
            placeholder="example@upi"
            placeholderTextColor="#94A3B8"
            value={upiId}
            onChangeText={setUpiId}
            autoCapitalize="none"
            keyboardType="email-address"
          />


          {/* RECEIVER NAME */}

          <Text style={styles.label}>
            Receiver's Name (Optional)
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Enter receiver's name"
            placeholderTextColor="#94A3B8"
            value={receiverName}
            onChangeText={setReceiverName}
          />


          {/* AMOUNT */}

          <Text style={styles.label}>
            Payment Amount *
          </Text>

          <View style={styles.amountContainer}>

            <Text style={styles.rupeeSymbol}>
              ₹
            </Text>

            <TextInput
              style={styles.amountInput}
              placeholder="0.00"
              placeholderTextColor="#94A3B8"
              value={amount}
              onChangeText={(value) => {
                if (/^\d*\.?\d{0,2}$/.test(value)) {
                  setAmount(value);
                }
              }}
              keyboardType="decimal-pad"
            />

          </View>


          {/* CONTINUE BUTTON */}

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleContinue}
          >

            <Text style={styles.primaryButtonText}>
              Review Transaction →
            </Text>

          </TouchableOpacity>


          {/* QR BUTTON */}

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => navigation.navigate('QRScanner')}
          >

            <Text style={styles.secondaryButtonText}>
              ▦  Scan QR Instead
            </Text>

          </TouchableOpacity>

        </View>


        {/* SECURITY INFORMATION */}

        <View style={styles.securityCard}>

          <Text style={styles.securityIcon}>
            🛡️
          </Text>

          <View style={styles.securityContent}>

            <Text style={styles.securityTitle}>
              Your Safety Matters
            </Text>

            <Text style={styles.securityDescription}>
              We will review the entered payment
              information before you decide what
              to do next.
            </Text>

          </View>

        </View>


        <Text style={styles.footer}>
          Pause. Verify. Pay with Confidence.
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
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 25,
  },

  heading: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#0F172A',
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 9,
    lineHeight: 21,
  },

  formCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    padding: 20,
    borderRadius: 20,
    elevation: 3,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 9,
    marginTop: 18,
  },

  input: {
    height: 53,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 11,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },

  amountContainer: {
    height: 58,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },

  rupeeSymbol: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2563EB',
    marginRight: 10,
  },

  amountInput: {
    flex: 1,
    fontSize: 20,
    color: '#0F172A',
  },

  primaryButton: {
    backgroundColor: '#2563EB',
    padding: 17,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 30,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: '#2563EB',
    padding: 16,
    borderRadius: 12,
    marginTop: 13,
    alignItems: 'center',
  },

  secondaryButtonText: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
  },

  securityCard: {
    backgroundColor: '#EFF6FF',
    marginHorizontal: 20,
    marginTop: 25,
    padding: 16,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },

  securityIcon: {
    fontSize: 28,
    marginRight: 13,
  },

  securityContent: {
    flex: 1,
  },

  securityTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1E40AF',
  },

  securityDescription: {
    fontSize: 12,
    color: '#475569',
    marginTop: 5,
    lineHeight: 18,
  },

  footer: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 25,
    marginBottom: 30,
  },

});
