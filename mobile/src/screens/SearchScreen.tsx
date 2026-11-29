import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  getDefaultRecentForCorridor,
  getPilotStationsForCorridor,
  getPilotTrainsForCorridor,
  type RecentItem,
} from '../constants/searchConstants';
import { getThemeColors } from '../constants/theme';
import { type Lang, TRANSLATIONS } from '../constants/translations';
import { wsClient } from '../services/wsClient';
import { useRailStore } from '../stores/useRailStore';
import type { CorridorId } from '../types/corridor';

const LANG_OPTIONS: { code: Lang; label: string; fullLabel: string }[] = [
  { code: 'EN', label: 'EN', fullLabel: 'English' },
  { code: 'HI', label: 'हिं', fullLabel: 'हिन्दी (Hindi)' },
  { code: 'OR', label: 'ଓଡ଼ି', fullLabel: 'ଓଡ଼ିଆ (Odia)' },
];

function formatCurrentTimeIST(date: Date): string {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
  const ist = new Date(utcMs + 19800000);
  const h24 = ist.getHours();
  const mins = ist.getMinutes().toString().padStart(2, '0');
  const secs = ist.getSeconds().toString().padStart(2, '0');
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = (h24 % 12 === 0 ? 12 : h24 % 12).toString().padStart(2, '0');
  return `${h12}:${mins}:${secs} ${period}`;
}

export const SearchScreen: React.FC = () => {
  const {
    activeCorridorId,
    backendOrigin,
    wsConnected,
    wsStatusText,
    language,
    theme,
    setLanguage,
    toggleTheme,
    switchCorridor,
    setBackendOrigin,
    selectTrainAndOpen,
  } = useRailStore();

  const t = TRANSLATIONS[language];
  const C = getThemeColors(theme);
  const isDark = theme === 'dark';
  const isKolkata = activeCorridorId === 'SER_HWH_KGP';

  const ecorStations = useMemo(() => getPilotStationsForCorridor('ECoR_BHC_PURI'), []);
  const serStations = useMemo(() => getPilotStationsForCorridor('SER_HWH_KGP'), []);
  const corridorStations = useMemo(
    () => getPilotStationsForCorridor(activeCorridorId),
    [activeCorridorId]
  );

  const allAvailableTrains = useMemo(
    () => [
      ...getPilotTrainsForCorridor('ECoR_BHC_PURI').map((tr) => ({
        ...tr,
        corridorId: 'ECoR_BHC_PURI' as CorridorId,
        corridorName: 'ECoR • Odisha',
      })),
      ...getPilotTrainsForCorridor('SER_HWH_KGP').map((tr) => ({
        ...tr,
        corridorId: 'SER_HWH_KGP' as CorridorId,
        corridorName: 'SER • Kolkata',
      })),
    ],
    []
  );

  const [nowClock, setNowClock] = useState(() => formatCurrentTimeIST(new Date()));
  const [currentStep, setCurrentStep] = useState<1 | 2>(1);
  const [fromStation, setFromStation] = useState('');
  const [toStation, setToStation] = useState('');
  const [trainQuery, setTrainQuery] = useState('');
  const [selectedRouteTrain, setSelectedRouteTrain] = useState<string | null>(null);
  const [unmatchedNotice, setUnmatchedNotice] = useState<string | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>(() =>
    getDefaultRecentForCorridor(activeCorridorId)
  );

  const [stationPickerTarget, setStationPickerTarget] = useState<'from' | 'to' | null>(null);
  const [showServerModal, setShowServerModal] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [urlInput, setUrlInput] = useState(backendOrigin);

  useEffect(() => {
    const id = setInterval(() => {
      setNowClock(formatCurrentTimeIST(new Date()));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setRecent(getDefaultRecentForCorridor(activeCorridorId));
    setSelectedRouteTrain(null);
    setUnmatchedNotice(null);
  }, [activeCorridorId]);

  const switchCorridorForStation = async (code: string, isFrom: boolean) => {
    const isSer = serStations.some((s) => s.code === code);
    const targetCorridor: CorridorId = isSer ? 'SER_HWH_KGP' : 'ECoR_BHC_PURI';
    if (targetCorridor === activeCorridorId) return;

    if (isSer) {
      if (isFrom && toStation && !serStations.some((s) => s.code === toStation)) {
        setToStation('');
      } else if (!isFrom && fromStation && !serStations.some((s) => s.code === fromStation)) {
        setFromStation('');
      }
    } else {
      if (isFrom && toStation && !ecorStations.some((s) => s.code === toStation)) {
        setToStation('');
      } else if (!isFrom && fromStation && !ecorStations.some((s) => s.code === fromStation)) {
        setFromStation('');
      }
    }
    await switchCorridor(targetCorridor);
  };

  const handleSelectStation = (code: string) => {
    const target = stationPickerTarget;
    setStationPickerTarget(null);
    if (target === 'from') {
      setFromStation(code);
      void switchCorridorForStation(code, true);
    } else if (target === 'to') {
      setToStation(code);
      void switchCorridorForStation(code, false);
    }
  };

  const handleSwap = () => {
    const temp = fromStation;
    setFromStation(toStation);
    setToStation(temp);
  };

  const routeTrains = useMemo(() => {
    if (!fromStation || !toStation || fromStation === toStation) {
      return getPilotTrainsForCorridor(activeCorridorId);
    }
    const routeCorridorId: CorridorId = serStations.some((s) => s.code === fromStation)
      ? 'SER_HWH_KGP'
      : 'ECoR_BHC_PURI';
    const stations = getPilotStationsForCorridor(routeCorridorId);
    const trains = getPilotTrainsForCorridor(routeCorridorId);
    const fromKm = stations.find((s) => s.code === fromStation)?.km ?? 0;
    const toKm = stations.find((s) => s.code === toStation)?.km ?? 0;
    return fromKm < toKm
      ? trains.filter((tr) => tr.direction === 'DN')
      : trains.filter((tr) => tr.direction === 'UP');
  }, [fromStation, toStation, activeCorridorId, serStations]);

  const autocompleteSuggestions = useMemo(() => {
    const q = trainQuery.trim().toLowerCase();
    if (!q) return [];
    return allAvailableTrains.filter(
      (tr) =>
        tr.no.toLowerCase().includes(q) ||
        tr.name.toLowerCase().includes(q) ||
        tr.origin.toLowerCase().includes(q) ||
        tr.destination.toLowerCase().includes(q)
    );
  }, [allAvailableTrains, trainQuery]);

  const displayedTrains = trainQuery.trim()
    ? autocompleteSuggestions
    : routeTrains.map((tr) => ({
        ...tr,
        corridorId: activeCorridorId,
        corridorName: isKolkata ? 'SER • Kolkata' : 'ECoR • Odisha',
      }));

  const handleGoToStep2 = () => {
    setUnmatchedNotice(null);
    if (fromStation && toStation && fromStation !== toStation) {
      const fromStn = corridorStations.find((s) => s.code === fromStation);
      const toStn = corridorStations.find((s) => s.code === toStation);
      const label = `${fromStn?.name ?? fromStation} (${fromStation}) → ${toStn?.name ?? toStation} (${toStation})`;
      setRecent((prev) => {
        const filtered = prev.filter(
          (r) => !(r.fromCode === fromStation && r.toCode === toStation)
        );
        return [{ id: String(Date.now()), label, fromCode: fromStation, toCode: toStation }, ...filtered].slice(0, 2);
      });
    }
    setSelectedRouteTrain(routeTrains[0]?.no ?? null);
    setCurrentStep(2);
  };

  const handleRecentClick = (item: RecentItem) => {
    setFromStation(item.fromCode);
    setToStation(item.toCode);
    void switchCorridorForStation(item.fromCode, true);
    setUnmatchedNotice(null);
    setCurrentStep(2);
  };

  const handleSelectTrainAndNavigate = async (
    trainNo: string,
    targetCorridorId?: CorridorId
  ) => {
    if (targetCorridorId && targetCorridorId !== activeCorridorId) {
      await switchCorridor(targetCorridorId);
    }
    selectTrainAndOpen(trainNo);
  };

  const handleTrackSubmit = () => {
    const q = trainQuery.trim();
    if (!q) {
      if (selectedRouteTrain) {
        void handleSelectTrainAndNavigate(selectedRouteTrain);
      } else if (displayedTrains[0]) {
        void handleSelectTrainAndNavigate(displayedTrains[0].no, displayedTrains[0].corridorId);
      }
      return;
    }

    const qLower = q.toLowerCase();
    const match =
      allAvailableTrains.find((tr) => tr.no === q && tr.corridorId === activeCorridorId) ||
      allAvailableTrains.find((tr) => tr.no === q) ||
      allAvailableTrains.find((tr) => tr.name.toLowerCase() === qLower && tr.corridorId === activeCorridorId) ||
      allAvailableTrains.find((tr) => tr.name.toLowerCase() === qLower) ||
      (q.length >= 2
        ? allAvailableTrains.find(
            (tr) =>
              (tr.no.includes(q) ||
                tr.name.toLowerCase().includes(qLower) ||
                qLower.includes(tr.name.toLowerCase())) &&
              tr.corridorId === activeCorridorId
          ) ||
          allAvailableTrains.find(
            (tr) =>
              tr.no.includes(q) ||
              tr.name.toLowerCase().includes(qLower) ||
              qLower.includes(tr.name.toLowerCase())
          )
        : null);

    if (match) {
      setUnmatchedNotice(null);
      void handleSelectTrainAndNavigate(match.no, match.corridorId);
    } else {
      setUnmatchedNotice(q);
    }
  };

  const handleSaveServer = () => {
    const trimmed = urlInput.trim();
    if (trimmed) {
      setBackendOrigin(trimmed);
      wsClient.connect(trimmed);
    }
    setShowServerModal(false);
  };

  const getStationLabel = (code: string) => {
    const found = [...ecorStations, ...serStations].find((s) => s.code === code);
    return found ? `${found.name} (${found.code})` : '';
  };

  const searchDisabled = !fromStation || !toStation || fromStation === toStation;
  const trackDisabled = !trainQuery.trim() && displayedTrains.length === 0;

  return (
    <View style={[styles.root, { backgroundColor: C.bg }]}>
      {/* Floating Pill Nav Bar (matching web PillNav aesthetic) */}
      <View style={[styles.navOuter, { backgroundColor: C.bg }]}>
        <View
          style={[
            styles.navBar,
            { backgroundColor: C.surface, borderColor: C.border },
          ]}
        >
          <View style={styles.navLeftGroup}>
            <View style={[styles.logoCircle, { backgroundColor: C.primary }]}>
              <Text style={[styles.logoText, { color: C.primaryText }]}>RP</Text>
            </View>
            <Text style={[styles.navBrand, { color: C.textBrand }]}>{t.nav.brand}</Text>
            <Pressable
              onPress={() => setShowServerModal(true)}
              style={({ pressed }) => [
                styles.statusPill,
                wsConnected ? styles.statusPillOnline : styles.statusPillOffline,
                pressed && styles.pressedSoft,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: wsConnected ? '#059669' : '#D97706' },
                ]}
              />
              <Text style={styles.statusPillText}>{wsConnected ? 'LIVE' : 'DEMO'}</Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Pressable
              onPress={toggleTheme}
              style={({ pressed }) => [
                styles.themeToggleBtn,
                { backgroundColor: C.surfaceMuted, borderColor: C.border },
                pressed && styles.pressedSoft,
              ]}
              accessibilityLabel="Toggle Dark Mode"
            >
              <Text style={{ fontSize: 16 }}>{isDark ? '☀️' : '🌙'}</Text>
            </Pressable>

            <Pressable
              onPress={() => setLangMenuOpen((v) => !v)}
              style={({ pressed }) => [
                styles.langMenuBtn,
                { backgroundColor: C.surfaceMuted, borderColor: C.border },
                langMenuOpen && { backgroundColor: C.primary, borderColor: C.primary },
                pressed && styles.pressedSoft,
              ]}
              accessibilityLabel="Select Language"
            >
              <Text
                style={[
                  styles.langMenuIcon,
                  { color: langMenuOpen ? C.primaryText : C.textBrand },
                ]}
              >
                ☰
              </Text>
              <Text
                style={[
                  styles.langMenuCode,
                  { color: langMenuOpen ? C.primaryText : C.textBrand },
                ]}
              >
                {language}
              </Text>
              <Text
                style={[
                  styles.langMenuCaret,
                  { color: langMenuOpen ? C.primaryText : C.textMuted },
                ]}
              >
                ▾
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Hamburger Language Dropdown */}
      <Modal
        visible={langMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLangMenuOpen(false)}
      >
        <Pressable
          style={styles.langDropdownBackdrop}
          onPress={() => setLangMenuOpen(false)}
        >
          <View style={[styles.langDropdownCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            <Text style={styles.langDropdownHeader}>SELECT LANGUAGE</Text>
            {LANG_OPTIONS.map((opt) => {
              const active = language === opt.code;
              return (
                <Pressable
                  key={opt.code}
                  onPress={() => {
                    setLanguage(opt.code);
                    setLangMenuOpen(false);
                  }}
                  style={({ pressed }) => [
                    styles.langDropdownItem,
                    active && styles.langDropdownItemActive,
                    pressed && styles.pressedSoft,
                  ]}
                >
                  <View style={styles.langDropdownLeft}>
                    <Text
                      style={[
                        styles.langDropdownBadge,
                        active && styles.langDropdownBadgeActive,
                      ]}
                    >
                      {opt.code}
                    </Text>
                    <Text
                      style={[
                        styles.langDropdownLabel,
                        active && styles.langDropdownLabelActive,
                      ]}
                    >
                      {opt.fullLabel}
                    </Text>
                  </View>
                  {active && <Text style={styles.langDropdownCheck}>✓</Text>}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Catchy Hero Tagline (headline removed per design) */}
        <View style={styles.heroWrap}>
          <View
            style={[
              styles.heroEyebrowPill,
              { backgroundColor: C.surfaceMuted, borderColor: C.border },
            ]}
          >
            <View style={[styles.heroEyebrowDot, { backgroundColor: C.accent }]} />
            <Text style={[styles.heroEyebrowText, { color: C.text }]}>
              {t.hero.eyebrow}
            </Text>
          </View>
          <Text style={[styles.heroSubtitle, { color: C.textBrand }]}>
            {t.hero.subtitle}
          </Text>
        </View>

        {/* Dedicated Pilot Corridor Selector Bar */}
        <View
          style={[
            styles.corridorBar,
            { backgroundColor: C.surface, borderColor: C.border },
          ]}
        >
          <View style={styles.corridorHeaderRow}>
            <Text style={[styles.corridorBarLabel, { color: C.textMuted }]}>
              PILOT CORRIDOR
            </Text>
            <View
              style={[
                styles.clockPill,
                { backgroundColor: C.surfaceAlt, borderColor: C.border },
              ]}
            >
              <Text style={[styles.clockText, { color: C.textMuted }]}>
                {nowClock} IST
              </Text>
            </View>
          </View>
          <View style={[styles.corridorSeg, { backgroundColor: C.surfaceMuted }]}>
            <Pressable
              onPress={() => void switchCorridor('ECoR_BHC_PURI')}
              style={[
                styles.corridorSegBtn,
                !isKolkata && [styles.corridorSegBtnActive, { backgroundColor: C.surface }],
              ]}
            >
              <Text
                style={[
                  styles.corridorSegText,
                  { color: C.textMuted },
                  !isKolkata && { color: isDark ? '#93C5FD' : '#1E1B4B' },
                ]}
              >
                ECoR • Odisha (BHC–PURI)
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void switchCorridor('SER_HWH_KGP')}
              style={[
                styles.corridorSegBtn,
                isKolkata && [styles.corridorSegBtnActive, { backgroundColor: C.surface }],
              ]}
            >
              <Text
                style={[
                  styles.corridorSegText,
                  { color: C.textMuted },
                  isKolkata && { color: isDark ? '#FCD34D' : '#451A03' },
                ]}
              >
                SER • Kolkata (HWH–KGP)
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 2-Step Stepper Card (matching Stepper.tsx + SearchCard.tsx) */}
        <View
          style={[
            styles.stepperCard,
            { backgroundColor: C.surface, borderColor: C.border },
          ]}
        >
          {/* Step Indicator Row */}
          <View style={[styles.stepIndicatorRow, { borderBottomColor: C.border }]}>
            <Pressable
              onPress={() => setCurrentStep(1)}
              style={styles.stepItem}
            >
              <View
                style={[
                  styles.stepCircle,
                  { backgroundColor: C.surfaceMuted },
                  currentStep >= 1 && { backgroundColor: C.primary },
                ]}
              >
                <Text
                  style={[
                    styles.stepCircleText,
                    { color: currentStep >= 1 ? C.primaryText : C.textMuted },
                  ]}
                >
                  {currentStep > 1 ? '✓' : '1'}
                </Text>
              </View>
              <Text
                style={[
                  styles.stepTitle,
                  { color: C.textMuted },
                  currentStep === 1 && { color: C.textBrand },
                ]}
              >
                {t.search.tabFind}
              </Text>
            </Pressable>

            <View
              style={[
                styles.stepConnector,
                { backgroundColor: C.border },
                currentStep === 2 && { backgroundColor: C.primary },
              ]}
            />

            <Pressable
              onPress={() => setCurrentStep(2)}
              style={styles.stepItem}
            >
              <View
                style={[
                  styles.stepCircle,
                  { backgroundColor: C.surfaceMuted },
                  currentStep === 2 && { backgroundColor: C.primary },
                ]}
              >
                <Text
                  style={[
                    styles.stepCircleText,
                    { color: currentStep === 2 ? C.primaryText : C.textMuted },
                  ]}
                >
                  2
                </Text>
              </View>
              <Text
                style={[
                  styles.stepTitle,
                  { color: C.textMuted },
                  currentStep === 2 && { color: C.textBrand },
                ]}
              >
                {t.search.tabTrack}
              </Text>
            </Pressable>
          </View>

          {currentStep === 1 ? (
            <View style={styles.stepBody}>
              {/* FROM */}
              <View>
                <Text style={[styles.inputLabel, { color: C.textMuted }]}>FROM</Text>
                <Pressable
                  onPress={() => setStationPickerTarget('from')}
                  style={[
                    styles.selectBox,
                    { backgroundColor: C.surfaceAlt, borderColor: C.border },
                  ]}
                >
                  <Text
                    style={[
                      styles.selectText,
                      { color: fromStation ? C.text : C.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {fromStation ? getStationLabel(fromStation) : t.search.fromPlaceholder}
                  </Text>
                  <Text style={[styles.chevron, { color: C.textMuted }]}>▾</Text>
                </Pressable>
              </View>

              {/* SWAP */}
              <View style={styles.swapRow}>
                <Pressable
                  onPress={handleSwap}
                  style={[
                    styles.swapCircle,
                    { backgroundColor: C.surface, borderColor: C.border },
                  ]}
                >
                  <Text style={[styles.swapIcon, { color: C.text }]}>⇅</Text>
                </Pressable>
              </View>

              {/* TO */}
              <View>
                <Text style={[styles.inputLabel, { color: C.textMuted }]}>TO</Text>
                <Pressable
                  onPress={() => setStationPickerTarget('to')}
                  style={[
                    styles.selectBox,
                    { backgroundColor: C.surfaceAlt, borderColor: C.border },
                  ]}
                >
                  <Text
                    style={[
                      styles.selectText,
                      { color: toStation ? C.text : C.textMuted },
                    ]}
                    numberOfLines={1}
                  >
                    {toStation ? getStationLabel(toStation) : t.search.toPlaceholder}
                  </Text>
                  <Text style={[styles.chevron, { color: C.textMuted }]}>▾</Text>
                </Pressable>
              </View>

              {/* Recent Routes Strip */}
              <View style={styles.recentStrip}>
                <View style={styles.recentLeft}>
                  <Text style={styles.recentLabel}>Recent:</Text>
                  {recent.length === 0 ? (
                    <Text style={styles.recentEmpty}>No recent routes</Text>
                  ) : (
                    recent.map((item) => (
                      <Pressable
                        key={item.id}
                        onPress={() => handleRecentClick(item)}
                        style={styles.recentPill}
                      >
                        <Text style={styles.recentPillText} numberOfLines={1}>
                          {item.label}
                        </Text>
                      </Pressable>
                    ))
                  )}
                </View>
                {recent.length > 0 && (
                  <Pressable onPress={() => setRecent([])}>
                    <Text style={styles.clearText}>Clear</Text>
                  </Pressable>
                )}
              </View>

              {/* Step 1 Footer */}
              <View style={styles.stepperFooterRight}>
                <Pressable
                  onPress={() => setCurrentStep(2)}
                  style={styles.ghostBtn}
                >
                  <Text style={styles.ghostBtnText}>Browse All Trains</Text>
                </Pressable>
                <Pressable
                  disabled={searchDisabled}
                  onPress={handleGoToStep2}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: C.primary },
                    searchDisabled && styles.primaryBtnDisabled,
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: C.primaryText }]}>
                    {t.search.btnSearch} →
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.stepBody}>
              <View>
                <Text style={styles.inputLabel}>TRAIN NUMBER OR NAME</Text>
                <TextInput
                  style={styles.textInput}
                  value={trainQuery}
                  onChangeText={(val) => {
                    setTrainQuery(val);
                    setUnmatchedNotice(null);
                  }}
                  placeholder={isKolkata ? "Enter train no. or name (e.g. 12821, Steel Express)" : "Enter train no. or name (e.g. 12821, Vande Bharat)"}
                  placeholderTextColor="#94A3B8"
                  returnKeyType="search"
                  onSubmitEditing={handleTrackSubmit}
                />
              </View>

              {unmatchedNotice && (
                <View style={styles.noticeBanner}>
                  <Text style={styles.noticeText}>
                    Live telemetry is currently active for{' '}
                    <Text style={{ fontWeight: '700' }}>
                      {isKolkata ? 'Howrah–Kharagpur' : 'Bhadrak–Puri'}
                    </Text>
                    . Choose one of the live trains below:
                  </Text>
                </View>
              )}

              <Text style={styles.listSectionLabel}>
                {trainQuery.trim()
                  ? `MATCHING TRAINS (${displayedTrains.length})`
                  : fromStation && toStation && fromStation !== toStation
                    ? `TRAINS ON ${fromStation} → ${toStation} (${displayedTrains.length})`
                    : `ACTIVE CORRIDOR TRAINS (${displayedTrains.length})`}
              </Text>

              {displayedTrains.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyBoxText}>
                    No matching trains found. Clear the search or switch corridor above.
                  </Text>
                </View>
              ) : (
                <View style={styles.trainList}>
                  {displayedTrains.map((tr) => {
                    const isSelected = selectedRouteTrain === tr.no && !trainQuery.trim();
                    const isAmber = tr.statusColor === 'amber';
                    return (
                      <Pressable
                        key={`${tr.no}-${tr.corridorId}`}
                        onPress={() => {
                          setSelectedRouteTrain(tr.no);
                          void handleSelectTrainAndNavigate(tr.no, tr.corridorId);
                        }}
                        style={[
                          styles.trainCard,
                          { backgroundColor: C.surfaceAlt, borderColor: C.border },
                          isSelected && styles.trainCardSelected,
                        ]}
                      >
                        <View style={styles.trainCardLeft}>
                          <View style={styles.trainIconBox}>
                            <Text style={styles.trainIconGlyph}>🚆</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <View style={styles.trainTitleRow}>
                              <Text style={styles.trainNo}>{tr.no}</Text>
                              <Text style={styles.trainName} numberOfLines={1}>
                                {tr.name}
                              </Text>
                            </View>
                            <Text style={styles.trainSub} numberOfLines={1}>
                              {tr.subtitle}
                            </Text>
                            <View style={styles.trainBadgeRow}>
                              <View
                                style={[
                                  styles.corridorTag,
                                  tr.corridorId === 'SER_HWH_KGP'
                                    ? styles.corridorTagSer
                                    : styles.corridorTagEcor,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.corridorTagText,
                                    tr.corridorId === 'SER_HWH_KGP'
                                      ? { color: '#78350F' }
                                      : { color: '#312E81' },
                                  ]}
                                >
                                  {tr.corridorName}
                                </Text>
                              </View>
                              <View
                                style={[
                                  styles.delayTag,
                                  isAmber ? styles.delayTagAmber : styles.delayTagEmerald,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.delayTagText,
                                    { color: isAmber ? '#92400E' : '#065F46' },
                                  ]}
                                >
                                  {tr.delayStatus}
                                </Text>
                              </View>
                            </View>
                          </View>
                        </View>
                        <Text style={styles.cardArrow}>→</Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}

              {/* Step 2 Footer */}
              <View style={styles.stepperFooterSplit}>
                <Pressable
                  onPress={() => setCurrentStep(1)}
                  style={styles.backBtn}
                >
                  <Text style={styles.backBtnText}>← Back</Text>
                </Pressable>
                <Pressable
                  disabled={trackDisabled}
                  onPress={handleTrackSubmit}
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: C.primary },
                    trackDisabled && styles.primaryBtnDisabled,
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: C.primaryText }]}>
                    {t.search.btnTrack} →
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>

        {/* ValueComparison (matching ValueComparison.tsx) */}
        <View style={[styles.comparisonCard, { backgroundColor: C.surface, borderColor: C.border }]}>
          <View style={[styles.compStandard, { backgroundColor: C.surfaceAlt }]}>
            <Text style={[styles.compStandardLabel, { color: C.textMuted }]}>{t.comparison.standardLabel}</Text>
            <Text style={[styles.compTitle, { color: C.text }]}>{t.comparison.standardTitle}</Text>
            <Text style={[styles.compDesc, { color: C.textMuted }]}>{t.comparison.standardDesc}</Text>
          </View>
          <View style={[styles.compDivider, { backgroundColor: C.border }]} />
          <View style={[styles.compRp, isDark && { backgroundColor: 'rgba(168, 218, 220, 0.12)' }]}>
            <Text style={styles.compRpLabel}>✓ {t.comparison.rpLabel}</Text>
            <Text style={[styles.compTitle, { color: C.text }]}>{t.comparison.rpTitle}</Text>
            <Text style={[styles.compDesc, { color: C.textMuted }]}>{t.comparison.rpDesc}</Text>
          </View>
        </View>

        {/* HowItWorks (matching HowItWorks.tsx) */}
        <View style={styles.stepsGrid}>
          {[
            { badge: t.steps.s1Badge, title: t.steps.s1Title, desc: t.steps.s1Desc, icon: '🔍' },
            { badge: t.steps.s2Badge, title: t.steps.s2Title, desc: t.steps.s2Desc, icon: '📈' },
            { badge: t.steps.s3Badge, title: t.steps.s3Title, desc: t.steps.s3Desc, icon: '🛡️' },
          ].map((step, i) => (
            <View key={i} style={[styles.howCard, { backgroundColor: C.surface, borderColor: C.border }]}>
              <View style={styles.howCardHeader}>
                <Text style={[styles.howBadge, { color: C.textBrand }]}>{step.badge}</Text>
                <View style={[styles.howIconBox, { backgroundColor: C.surfaceMuted }]}>
                  <Text style={{ fontSize: 14 }}>{step.icon}</Text>
                </View>
              </View>
              <Text style={[styles.howTitle, { color: C.text }]}>{step.title}</Text>
              <Text style={[styles.howDesc, { color: C.textMuted }]}>{step.desc}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Station Picker Modal (tap above sheet to close) */}
      <Modal
        visible={stationPickerTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setStationPickerTarget(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setStationPickerTarget(null)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalSheet,
              { backgroundColor: C.surface, borderTopWidth: 1, borderColor: C.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: C.textBrand }]}>
                {stationPickerTarget === 'from'
                  ? 'Select Departure Station'
                  : 'Select Destination Station'}
              </Text>
              <Pressable onPress={() => setStationPickerTarget(null)}>
                <Text style={[styles.modalClose, { color: C.textMuted }]}>✕</Text>
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 420 }}>
              <Text style={[styles.groupHeader, { color: C.textMuted }]}>
                Bhadrak – Puri (ECoR)
              </Text>
              {ecorStations.map((s) => (
                <Pressable
                  key={`ecor-${s.code}`}
                  onPress={() => handleSelectStation(s.code)}
                  style={[styles.stationOption, { borderBottomColor: C.border }]}
                >
                  <Text style={[styles.stationOptName, { color: C.text }]}>{s.name}</Text>
                  <Text
                    style={[
                      styles.stationOptCode,
                      { backgroundColor: C.surfaceMuted, color: C.textBrand },
                    ]}
                  >
                    {s.code}
                  </Text>
                </Pressable>
              ))}
              <Text style={[styles.groupHeader, { color: C.textMuted, marginTop: 12 }]}>
                Howrah – Kharagpur (SER)
              </Text>
              {serStations.map((s) => (
                <Pressable
                  key={`ser-${s.code}`}
                  onPress={() => handleSelectStation(s.code)}
                  style={[styles.stationOption, { borderBottomColor: C.border }]}
                >
                  <Text style={[styles.stationOptName, { color: C.text }]}>{s.name}</Text>
                  <Text
                    style={[
                      styles.stationOptCode,
                      { backgroundColor: C.surfaceMuted, color: C.textBrand },
                    ]}
                  >
                    {s.code}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Backend Connection Modal */}
      <Modal
        visible={showServerModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowServerModal(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setShowServerModal(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.serverModalCard,
              { backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: C.textBrand }]}>
                Backend Telemetry Server
              </Text>
              <Pressable onPress={() => setShowServerModal(false)}>
                <Text style={[styles.modalClose, { color: C.textMuted }]}>✕</Text>
              </Pressable>
            </View>
            <Text style={[styles.serverHint, { color: C.textMuted }]}>
              Status: {wsStatusText}. Connected to {backendOrigin}.
            </Text>
            <TextInput
              style={[
                styles.textInput,
                { backgroundColor: C.surfaceAlt, borderColor: C.border, color: C.text },
              ]}
              value={urlInput}
              onChangeText={setUrlInput}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="https://railpulse.rohitj.in"
              placeholderTextColor={C.textMuted}
            />
            <View style={[styles.stepperFooterSplit, { marginTop: 14 }]}>
              <Pressable
                onPress={() => setShowServerModal(false)}
                style={[
                  styles.backBtn,
                  { backgroundColor: C.surfaceAlt, borderColor: C.border },
                ]}
              >
                <Text style={[styles.backBtnText, { color: C.text }]}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveServer}
                style={[styles.primaryBtn, { backgroundColor: C.primary }]}
              >
                <Text style={[styles.primaryBtnText, { color: C.primaryText }]}>
                  Connect
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F4F7FA' },
  pressedSoft: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  navOuter: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    backgroundColor: '#F4F7FA',
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    gap: 10,
  },
  navLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  logoCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0F294A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: '#00C4DC', fontWeight: '900', fontSize: 13.5 },
  navBrand: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1.1,
    color: '#0F294A',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 30,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillOnline: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  statusPillOffline: { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' },
  statusDot: { width: 7, height: 7, borderRadius: 3.5 },
  statusPillText: { fontSize: 11, fontWeight: '800', color: '#1E293B' },
  clockPill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  clockText: { fontSize: 10.5, fontWeight: '700', color: '#475569' },
  themeToggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langMenuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  langMenuBtnOpen: {
    backgroundColor: '#0F294A',
    borderColor: '#0F294A',
  },
  langMenuIcon: { fontSize: 16, fontWeight: '800', color: '#0F294A' },
  langMenuCode: { fontSize: 12, fontWeight: '800', color: '#0F294A' },
  langMenuCaret: { fontSize: 11, color: '#64748B' },
  langDropdownBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.25)',
    alignItems: 'flex-end',
    paddingTop: 72,
    paddingRight: 16,
  },
  langDropdownCard: {
    width: 210,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
    shadowColor: '#0F172A',
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 8,
    gap: 4,
  },
  langDropdownHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  langDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 10,
  },
  langDropdownItemActive: {
    backgroundColor: '#EEF2FF',
  },
  langDropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langDropdownBadge: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#475569',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  langDropdownBadgeActive: {
    backgroundColor: '#0F294A',
    color: '#FFFFFF',
  },
  langDropdownLabel: { fontSize: 13.5, fontWeight: '600', color: '#1E293B' },
  langDropdownLabelActive: { fontWeight: '800', color: '#0F294A' },
  langDropdownCheck: { fontSize: 14, fontWeight: '900', color: '#0F294A' },

  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingTop: 10, paddingBottom: 32, gap: 14 },

  heroWrap: { alignItems: 'center', paddingTop: 4, paddingHorizontal: 8, gap: 8 },
  heroEyebrowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E0F2FE',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroEyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0284C7',
  },
  heroEyebrowText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#0369A1',
    letterSpacing: 0.9,
  },
  heroSubtitle: {
    fontSize: 15,
    color: '#0F294A',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '600',
  },

  corridorBar: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 11,
    gap: 8,
  },
  corridorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  corridorBarLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  corridorSeg: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  corridorSegBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 9,
    alignItems: 'center',
  },
  corridorSegBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  corridorSegText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  corridorSegTextEcorActive: { color: '#1E1B4B' },
  corridorSegTextSerActive: { color: '#451A03' },

  stepperCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: { backgroundColor: '#0F294A' },
  stepCircleText: { fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  stepCircleTextInactive: { color: '#475569' },
  stepTitle: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  stepTitleActive: { color: '#0F294A' },
  stepConnector: {
    flex: 1,
    height: 2,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 10,
    borderRadius: 2,
  },
  stepConnectorActive: { backgroundColor: '#0F294A' },

  stepBody: { gap: 10 },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  selectBox: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectText: { fontSize: 14, fontWeight: '600', color: '#0F172A', flex: 1 },
  selectPlaceholder: { color: '#94A3B8', fontWeight: '400' },
  chevron: { fontSize: 14, color: '#64748B', marginLeft: 8 },
  swapRow: { alignItems: 'center', marginVertical: -4, zIndex: 2 },
  swapCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapIcon: { fontSize: 16, fontWeight: '800', color: '#475569' },

  recentStrip: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  recentLeft: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  recentLabel: { fontSize: 11, fontWeight: '700', color: '#94A3B8' },
  recentEmpty: { fontSize: 11, color: '#94A3B8', fontStyle: 'italic' },
  recentPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    maxWidth: '100%',
  },
  recentPillText: { fontSize: 11, fontWeight: '600', color: '#334155' },
  clearText: { fontSize: 11, fontWeight: '600', color: '#94A3B8' },

  stepperFooterRight: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    gap: 10,
  },
  stepperFooterSplit: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    gap: 10,
  },
  ghostBtn: { paddingVertical: 10, paddingHorizontal: 10 },
  ghostBtnText: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  backBtn: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  backBtnText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  primaryBtn: {
    backgroundColor: '#0F294A',
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  primaryBtnDisabled: { opacity: 0.45 },
  primaryBtnText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },

  textInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
  },
  noticeBanner: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 10,
  },
  noticeText: { fontSize: 12, color: '#334155', lineHeight: 17 },
  listSectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.8,
  },
  emptyBox: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  emptyBoxText: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  trainList: { gap: 8 },
  trainCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  trainCardSelected: {
    borderColor: '#0F294A',
    backgroundColor: '#F8FAFC',
  },
  trainCardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  trainIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trainIconGlyph: { fontSize: 18 },
  trainTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trainNo: { fontSize: 14, fontWeight: '900', color: '#0F294A' },
  trainName: { fontSize: 13.5, fontWeight: '700', color: '#1E293B', flex: 1 },
  trainSub: { fontSize: 11.5, color: '#64748B', marginTop: 2 },
  trainBadgeRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  corridorTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  corridorTagEcor: { backgroundColor: '#EEF2FF' },
  corridorTagSer: { backgroundColor: '#FEF3C7' },
  corridorTagText: { fontSize: 10, fontWeight: '800' },
  delayTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  delayTagAmber: { backgroundColor: '#FEF3C7' },
  delayTagEmerald: { backgroundColor: '#D1FAE5' },
  delayTagText: { fontSize: 10, fontWeight: '800' },
  cardArrow: { fontSize: 16, fontWeight: '800', color: '#0F294A', marginLeft: 8 },

  comparisonCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  compStandard: { backgroundColor: '#F8FAFC', padding: 16, gap: 4 },
  compDivider: { height: 1, backgroundColor: '#E2E8F0' },
  compRp: { backgroundColor: '#ECFDF5', padding: 16, gap: 4 },
  compStandardLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.7,
  },
  compRpLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#065F46',
    letterSpacing: 0.7,
  },
  compTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  compDesc: { fontSize: 13, color: '#475569', lineHeight: 19 },

  stepsGrid: { gap: 10 },
  howCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
  },
  howCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  howBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F294A',
    opacity: 0.75,
    letterSpacing: 0.8,
  },
  howIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  howTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  howDesc: { fontSize: 13, color: '#475569', marginTop: 4, lineHeight: 19 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    paddingBottom: 28,
  },
  serverModalCard: {
    backgroundColor: '#FFFFFF',
    margin: 18,
    marginBottom: 'auto',
    marginTop: 'auto',
    borderRadius: 20,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0F294A' },
  modalClose: { fontSize: 18, fontWeight: '700', color: '#64748B', padding: 4 },
  groupHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  stationOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  stationOptName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  stationOptCode: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F294A',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  serverHint: { fontSize: 12, color: '#475569', marginBottom: 10, lineHeight: 17 },
});
