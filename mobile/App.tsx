import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CabModal } from './src/components/CabModal';
import { DemoModal } from './src/components/DemoModal';
import { ThemeWaveOverlay } from './src/components/ThemeWaveOverlay';
import { TopHeader } from './src/components/TopHeader';
import { getThemeColors } from './src/constants/theme';
import { MapScreen } from './src/screens/MapScreen';
import { OverviewScreen } from './src/screens/OverviewScreen';
import { RescueScreen } from './src/screens/RescueScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import { TimelineScreen } from './src/screens/TimelineScreen';
import { evaluateRescue, fetchCorridorState, fetchForecast } from './src/services/api';
import { wsClient } from './src/services/wsClient';
import { type MobileTab, useRailStore } from './src/stores/useRailStore';

const DASHBOARD_TABS: Array<{ id: MobileTab; label: string; icon: string }> = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'timeline', label: 'Timeline', icon: '🚆' },
  { id: 'map', label: 'Live Map', icon: '🗺️' },
  { id: 'rescue', label: 'Rescue', icon: '🚕' },
];

export default function App() {
  const {
    backendOrigin,
    currentView,
    theme,
    activeCorridorId,
    activeTab,
    selectedTrain,
    passengerStatus,
    destinationCode,
    transferBufferMins,
    activeSnapshot,
    wsConnected,
    setActiveTab,
    updateSnapshot,
    advanceOfflineSim,
    setForecast,
    setRescue,
  } = useRailStore();

  useEffect(() => {
    fetchCorridorState(backendOrigin).then(updateSnapshot).catch(() => {});
    wsClient.connect(backendOrigin);
    return () => {
      wsClient.disconnect();
    };
  }, [backendOrigin, updateSnapshot]);

  // Run local simulation tick when offline so standalone APKs animate smoothly
  useEffect(() => {
    if (wsConnected) return;
    const timer = setInterval(() => {
      advanceOfflineSim(15);
    }, 1500);
    return () => clearInterval(timer);
  }, [wsConnected, advanceOfflineSim]);

  const simBucket = Math.floor((activeSnapshot.tick_utc || 0) / 30);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const fc = await fetchForecast(backendOrigin, selectedTrain, activeCorridorId);
      if (!mounted) return;
      setForecast(fc);

      const targetStop =
        fc.station_timeline.find((s) => s.station_code === destinationCode) ??
        fc.station_timeline[fc.station_timeline.length - 1];
      const deadlineEpoch = targetStop?.sched_arr_epoch
        ? targetStop.sched_arr_epoch + (transferBufferMins + 15) * 60
        : (activeSnapshot.tick_utc || 1795071480) + 3600;

      const res = await evaluateRescue(backendOrigin, {
        train_no: selectedTrain,
        destination_code: targetStop?.station_code ?? destinationCode,
        connection_deadline_utc: deadlineEpoch,
        transfer_buffer_mins: transferBufferMins,
        passenger_status: passengerStatus,
      });
      if (mounted) setRescue(res);
    };

    load().catch(() => {});
    return () => {
      mounted = false;
    };
  }, [
    backendOrigin,
    activeCorridorId,
    selectedTrain,
    passengerStatus,
    destinationCode,
    transferBufferMins,
    simBucket,
    setForecast,
    setRescue,
  ]);

  const C = getThemeColors(theme);

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={[
          styles.safeArea,
          { backgroundColor: currentView === 'landing' ? C.bg : C.bgDashboard },
        ]}
        edges={['top', 'bottom']}
      >
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        {currentView === 'landing' ? (
          <SearchScreen />
        ) : (
          <View style={styles.dashboardRoot}>
            <TopHeader />
            <View style={styles.screenArea}>
              {activeTab === 'overview' && <OverviewScreen />}
              {activeTab === 'timeline' && <TimelineScreen />}
              {activeTab === 'map' && <MapScreen />}
              {activeTab === 'rescue' && <RescueScreen />}
            </View>

            <View
              style={[
                styles.tabBar,
                { backgroundColor: C.tabBarBg, borderTopColor: C.border },
              ]}
            >
              {DASHBOARD_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setActiveTab(tab.id)}
                    style={({ pressed }) => [
                      styles.tabItem,
                      pressed && { transform: [{ scale: 0.95 }], opacity: 0.85 },
                    ]}
                  >
                    <View
                      style={[
                        styles.tabIconWrap,
                        active && { backgroundColor: C.tabActiveBg },
                      ]}
                    >
                      <Text style={[styles.tabIcon, active && styles.tabIconActive]}>
                        {tab.icon}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.tabLabel,
                        { color: active ? C.textBrand : C.textMuted },
                        active && { fontWeight: '800' },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <DemoModal />
            <CabModal />
          </View>
        )}
        <ThemeWaveOverlay />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FAF9F6' },
  dashboardRoot: { flex: 1 },
  screenArea: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 8,
    paddingBottom: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabIconWrap: {
    width: 48,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrapActive: {
    backgroundColor: '#EEF2FF',
  },
  tabIcon: { fontSize: 23, opacity: 0.6 },
  tabIconActive: { opacity: 1, transform: [{ scale: 1.06 }] },
  tabLabel: { fontSize: 11.5, fontWeight: '600', color: '#64748B' },
  tabLabelActive: { color: '#0F294A', fontWeight: '800' },
});
