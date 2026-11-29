

import React, { useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';

import {
  CameraView,
  useCameraPermissions,
} from 'expo-camera';

import { COLORS } from '../constants/theme';

export default function QRScannerScreen({ navigation }) {

  const [permission, requestPermission] = useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const [scanMessage, setScanMessage] = useState('');

  // Extract UPI details from QR data
  const parseUPI = (qrData) => {

    try {

      const url = new URL(qrData);

      if (
        url.protocol !== 'upi:' ||
        url.hostname.toLowerCase() !== 'pay'
      ) {
        return null;
      }

      const upiId = url.searchParams.get('pa');
      const receiverName = url.searchParams.get('pn') || '';
      const amountText = url.searchParams.get('am');

      if (!upiId || !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(upiId)) {
        return null;
      }

      const amount = amountText ? Number(amountText) : 0;

      if (amountText && (!Number.isFinite(amount) || amount <= 0)) {
        return null;
      }

      return {
        upiId,
        receiverName,
        amount,
      };

    } catch (error) {
      return null;
    }

  };


  // Handle QR scanning
  const handleBarcodeScanned = ({ data }) => {

    if (scanned) return;

    setScanned(true);

    const details = parseUPI(data);

    if (!details) {

      setScanMessage(
        'This QR code is not a valid supported UPI payment QR. Please try another.'
      );

      return;
    }

    setScanMessage('UPI QR detected successfully!');

    navigation.navigate('Transaction', {
      upiId: details.upiId,
      receiverName: details.receiverName,
      amount: details.amount,
    });

  };


  // Permission loading
  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }


  // Permission not granted
  if (!permission.granted) {

    return (

      <View style={styles.permissionContainer}>

        <Text style={styles.permissionIcon}>📷</Text>

        <Text style={styles.permissionTitle}>
          Camera Permission Required
        </Text>

        <Text style={styles.permissionDescription}>
          Allow camera access to scan UPI QR codes
          and extract payment details.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={requestPermission}
        >

          <Text style={styles.primaryButtonText}>
            Allow Camera Access
          </Text>

        </TouchableOpacity>

        {permission.canAskAgain === false && (
          <Text style={styles.permissionDescription}>
            Please enable camera permission in your phone settings.
          </Text>
        )}

      </View>

    );

  }


  return (

    <View style={styles.container}>

      <StatusBar
        backgroundColor="#0F172A"
        barStyle="light-content"
      />

      <View style={styles.header}>

        <Text style={styles.title}>
          Scan Payment QR
        </Text>

        <Text style={styles.subtitle}>
          Position the UPI QR code inside the scanning frame.
        </Text>

      </View>


      {/* CAMERA */}

      <View style={styles.cameraContainer}>

        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{
            barcodeTypes: ['qr'],
          }}
          onBarcodeScanned={
            scanned ? undefined : handleBarcodeScanned
          }
        />

        {/* SCANNER FRAME */}

        {!scanned && (

          <View style={styles.overlay}>

            <View style={styles.scanFrame} />

            <Text style={styles.scanText}>
              Align QR code inside this box
            </Text>

          </View>

        )}

      </View>


      {/* RESULT MESSAGE */}

      {scanMessage !== '' && (

        <Text style={styles.resultMessage}>
          {scanMessage}
        </Text>

      )}


      {/* RESCAN BUTTON */}

      {scanned && (

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => {
            setScanned(false);
            setScanMessage('');
          }}
        >

          <Text style={styles.primaryButtonText}>
            Scan Again
          </Text>

        </TouchableOpacity>

      )}


      <View style={styles.bottomInfo}>

        <Text style={styles.securityIcon}>🛡️</Text>

        <Text style={styles.securityText}>
          Always verify the receiver details before
          proceeding with a payment.
        </Text>

      </View>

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
    backgroundColor: '#0F172A',
  },

  title: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  subtitle: {
    fontSize: 13,
    color: '#CBD5E1',
    marginTop: 8,
    lineHeight: 20,
  },

  cameraContainer: {
    flex: 1,
    margin: 18,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },

  camera: {
    flex: 1,
  },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },

  scanFrame: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: '#60A5FA',
    borderRadius: 20,
    backgroundColor: 'transparent',
  },

  scanText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 25,
    backgroundColor: '#0F172A',
    padding: 10,
    borderRadius: 8,
    overflow: 'hidden',
  },

  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 25,
  },

  permissionIcon: {
    fontSize: 55,
    marginBottom: 20,
  },

  permissionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0F172A',
    textAlign: 'center',
  },

  permissionDescription: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 22,
  },

  primaryButton: {
    backgroundColor: '#2563EB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    margin: 20,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  resultMessage: {
    textAlign: 'center',
    color: '#0F172A',
    fontSize: 14,
    paddingHorizontal: 20,
  },

  bottomInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 16,
    margin: 18,
    borderRadius: 12,
  },

  securityIcon: {
    fontSize: 25,
    marginRight: 12,
  },

  securityText: {
    flex: 1,
    color: '#1E40AF',
    fontSize: 12,
    lineHeight: 19,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

});

