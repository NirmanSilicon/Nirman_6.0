

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Import all screens
import HomeScreen from '../screens/HomeScreen';
import PaymentScreen from '../screens/PaymentScreen';
import QRScannerScreen from '../screens/QRScannerScreen';
import TransactionScreen from '../screens/TransactionScreen';
import RiskResultScreen from '../screens/RiskResultScreen';
import ContactScreen from '../screens/ContactScreen';
import ApprovalWaitingScreen from '../screens/ApprovalWaitingScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {

  return (
    <NavigationContainer>

      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: true,
          headerStyle: {
            backgroundColor: '#0F172A',
          },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      >

        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="Payment"
          component={PaymentScreen}
          options={{ title: 'Enter Payment Details' }}
        />

        <Stack.Screen
          name="QRScanner"
          component={QRScannerScreen}
          options={{ title: 'Scan QR Code' }}
        />

        <Stack.Screen
          name="Transaction"
          component={TransactionScreen}
          options={{ title: 'Transaction Details' }}
        />

        <Stack.Screen
          name="RiskResult"
          component={RiskResultScreen}
          options={{ title: 'Risk Analysis' }}
        />

        <Stack.Screen
          name="Contact"
          component={ContactScreen}
          options={{ title: 'Trusted Contact' }}
        />

        <Stack.Screen
          name="ApprovalWaiting"
          component={ApprovalWaitingScreen}
          options={{ title: 'Approval Status' }}
        />

      </Stack.Navigator>

    </NavigationContainer>
  );
}
