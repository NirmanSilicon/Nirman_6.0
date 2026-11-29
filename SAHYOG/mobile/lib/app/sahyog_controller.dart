import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';

import '../core/api/api_client.dart';
import '../core/api/api_config.dart';
import '../core/api/api_exception.dart';
import '../core/api/api_session.dart';
import '../core/api/demo_access_service.dart';
import '../core/api/models/dashboard_models.dart';
import '../core/api/models/demo_models.dart';
import '../core/api/models/hospital_models.dart';
import '../core/api/models/incident_models.dart';
import '../core/api/models/reading_models.dart';
import '../core/api/models/verification_model.dart';
import '../core/api/repositories/authentication_repository.dart';
import '../core/api/repositories/dashboard_repository.dart';
import '../core/api/repositories/demo_repository.dart';
import '../core/api/repositories/health_repository.dart';
import '../core/api/repositories/hospital_repository.dart';
import '../core/api/repositories/incident_repository.dart';
import '../core/api/repositories/location_repository.dart';
import '../core/api/repositories/reading_repository.dart';
import '../core/api/repositories/verification_repository.dart';
import '../core/buffer/last_moments_buffer.dart';
import '../core/config/backend_settings.dart';
import '../core/location/location_models.dart';
import '../core/location/location_service.dart';
import '../core/location/simulated_location_provider.dart';
import '../features/monitoring/domain/hr_sample.dart';
import '../features/monitoring/domain/sim_scenario.dart';
import '../features/monitoring/domain/simulator_heart_rate_source.dart';

enum BackendLinkState { checking, connected, offline }

enum LocationAccessState { unrequested, granted, denied }

class ActivityLogEntry {
  const ActivityLogEntry({
    required this.id,
    required this.timestamp,
    required this.category,
    required this.title,
    required this.detail,
  });

  final String id;
  final DateTime timestamp;
  final String category;
  final String title;
  final String detail;
}

class ScenarioRunRecord {
  const ScenarioRunRecord({
    required this.demoRunId,
    required this.scenario,
    required this.startedAt,
    required this.statusLabel,
    this.incidentId,
  });

  final String demoRunId;
  final SimScenario scenario;
  final DateTime startedAt;
  final String statusLabel;
  final String? incidentId;
}

/// Unified state controller for the SAHYOG Android application.
///
/// Keeps backend state authoritative: never invents incident outcomes locally,
/// never claims simulated readings are real wearable data, and uses ephemeral
/// in-memory authentication provisioned via public `/auth/register` + `/auth/token`.
class SahyogController extends ChangeNotifier {
  SahyogController({
    String? initialBaseUrl,
    ApiSession? apiSession,
    AuthenticationRepository? authRepository,
    DemoRepository? demoRepository,
    ReadingRepository? readingRepository,
    IncidentRepository? incidentRepository,
    VerificationRepository? verificationRepository,
    DashboardRepository? dashboardRepository,
    HospitalRepository? hospitalRepository,
    LocationRepository? locationRepository,
    HealthRepository? healthRepository,
    LocationService? locationService,
  }) : _baseUrl = initialBaseUrl ?? BackendSettings.defaultDevelopmentBaseUrl(),
       _injectedAuthRepo = authRepository,
       _injectedDemoRepo = demoRepository,
       _injectedReadingRepo = readingRepository,
       _injectedIncidentRepo = incidentRepository,
       _injectedVerificationRepo = verificationRepository,
       _injectedDashboardRepo = dashboardRepository,
       _injectedHospitalRepo = hospitalRepository,
       _injectedLocationRepo = locationRepository,
       _injectedHealthRepo = healthRepository,
       _locationService =
           locationService ??
           LocationService(provider: SimulatedLocationProvider()) {
    session =
        apiSession ??
        dashboardRepository?.session ??
        ApiSession();
    _rebuildClient(_baseUrl);
  }

  late final ApiSession session;
  final AuthenticationRepository? _injectedAuthRepo;
  final DemoRepository? _injectedDemoRepo;
  final ReadingRepository? _injectedReadingRepo;
  final IncidentRepository? _injectedIncidentRepo;
  final VerificationRepository? _injectedVerificationRepo;
  final DashboardRepository? _injectedDashboardRepo;
  final HospitalRepository? _injectedHospitalRepo;
  final LocationRepository? _injectedLocationRepo;
  final HealthRepository? _injectedHealthRepo;
  final LocationService _locationService;

  ApiClient? _ownedClient;
  HealthRepository? _ownedHealthRepo;

  late AuthenticationRepository authRepository;
  late DemoRepository demoRepository;
  late ReadingRepository readingRepository;
  late IncidentRepository incidentRepository;
  late VerificationRepository verificationRepository;
  late DashboardRepository dashboardRepository;
  late HospitalRepository hospitalRepository;
  late LocationRepository locationRepository;
  late HealthRepository healthRepository;

  final LastMomentsBuffer _buffer = LastMomentsBuffer(maxSamples: 60, maxMs: 120000);

  String _baseUrl;
  String? _subjectUserId;
  BackendLinkState _linkState = BackendLinkState.checking;
  String _backendServiceName = 'sahyog-backend';
  String? _connectionError;
  bool _isBootstrapping = false;
  Future<void>? _bootstrapFuture;
  bool _isRefreshing = false;
  DateTime? _lastSyncAt;

  DashboardOverviewResponse? _overview;
  List<IncidentResponse> _incidents = const [];
  IncidentResponse? _selectedIncident;

  bool _isScenarioRunning = false;
  SimScenario? _activeScenario;
  String _scenarioPhaseLabel = 'Ready to start a backend-verified scenario';
  String? _activeDemoRunId;
  String? _activeIncidentId;
  String? _lastDetectionStatus;
  String? _scenarioError;
  bool _isVerifying = false;
  int _scenarioToken = 0;

  LocationAccessState _locationAccessState = LocationAccessState.unrequested;
  bool _isLoadingLocation = false;
  LocationReading? _deviceLocation;
  LocationSnapshotResponse? _backendLocation;
  NearbyHospitalsResponse? _nearbyHospitals;
  String? _locationError;

  final List<HrSample> _sessionSamples = [];
  final List<ActivityLogEntry> _activityLog = [];
  final List<ScenarioRunRecord> _scenarioHistory = [];
  Timer? _incidentPollTimer;
  bool _disposed = false;

  String get baseUrl => _baseUrl;
  String? get subjectUserId => _subjectUserId;
  BackendLinkState get linkState => _linkState;
  String get backendServiceName => _backendServiceName;
  String? get connectionError => _connectionError;
  bool get isBootstrapping => _isBootstrapping;
  bool get isRefreshing => _isRefreshing;
  DateTime? get lastSyncAt => _lastSyncAt;

  DashboardOverviewResponse? get overview => _overview;
  List<IncidentResponse> get incidents => List.unmodifiable(_incidents);
  IncidentResponse? get selectedIncident => _selectedIncident;

  bool get isScenarioRunning => _isScenarioRunning;
  SimScenario? get activeScenario => _activeScenario;
  String get scenarioPhaseLabel => _scenarioPhaseLabel;
  String? get activeDemoRunId => _activeDemoRunId;
  String? get activeIncidentId => _activeIncidentId;
  String? get lastDetectionStatus => _lastDetectionStatus;
  String? get scenarioError => _scenarioError;
  bool get isVerifying => _isVerifying;

  LocationAccessState get locationAccessState => _locationAccessState;
  bool get isLoadingLocation => _isLoadingLocation;
  LocationReading? get deviceLocation => _deviceLocation;
  LocationSnapshotResponse? get backendLocation => _backendLocation;
  NearbyHospitalsResponse? get nearbyHospitals => _nearbyHospitals;
  String? get locationError => _locationError;

  List<HrSample> get sessionSamples => List.unmodifiable(_sessionSamples);
  List<ActivityLogEntry> get activityLog => List.unmodifiable(_activityLog);
  List<ScenarioRunRecord> get scenarioHistory => List.unmodifiable(_scenarioHistory);

  int get activeIncidentCount => _incidents.where((item) => _isActiveStatus(item.status)).length;

  int get resolvedIncidentCount =>
      _incidents.where((item) => item.status.toUpperCase().startsWith('RESOLVED')).length;

  IncidentResponse? get activeVerificationIncident {
    for (final item in _incidents) {
      if (item.status.toUpperCase() == 'PENDING_VERIFICATION') {
        return item;
      }
    }
    if (_selectedIncident?.status.toUpperCase() == 'PENDING_VERIFICATION') {
      return _selectedIncident;
    }
    return null;
  }

  static bool _isActiveStatus(String status) {
    final normalized = status.toUpperCase();
    return normalized == 'PENDING_VERIFICATION' ||
        normalized == 'ESCALATION_IN_PROGRESS' ||
        normalized == 'ESCALATED';
  }

  void _rebuildClient(String rawUrl) {
    _ownedClient?.close();
    _ownedHealthRepo?.close();

    final config = ApiConfig.fromBaseUrl(rawUrl);
    _baseUrl = config.baseUrl;

    final client = ApiClient(config: config);
    _ownedClient = client;

    authRepository =
        _injectedAuthRepo ?? AuthenticationRepository(client: client, session: session);
    demoRepository =
        _injectedDemoRepo ?? DemoRepository(client: client, session: session);
    readingRepository =
        _injectedReadingRepo ?? ReadingRepository(client: client, session: session);
    incidentRepository =
        _injectedIncidentRepo ?? IncidentRepository(client: client, session: session);
    verificationRepository =
        _injectedVerificationRepo ?? VerificationRepository(client: client, session: session);
    dashboardRepository =
        _injectedDashboardRepo ?? DashboardRepository(client: client, session: session);
    hospitalRepository =
        _injectedHospitalRepo ?? HospitalRepository(client: client, session: session);
    locationRepository =
        _injectedLocationRepo ?? LocationRepository(client: client, session: session);

    if (_injectedHealthRepo != null) {
      healthRepository = _injectedHealthRepo;
    } else {
      _ownedHealthRepo = HealthRepository(config: config);
      healthRepository = _ownedHealthRepo!;
    }
  }

  void _safeNotify() {
    if (!_disposed) {
      notifyListeners();
    }
  }

  void _appendActivity(String category, String title, String detail) {
    final id = '${DateTime.now().microsecondsSinceEpoch}-${_activityLog.length}';
    _activityLog.insert(
      0,
      ActivityLogEntry(
        id: id,
        timestamp: DateTime.now().toUtc(),
        category: category,
        title: title,
        detail: detail,
      ),
    );
    if (_activityLog.length > 40) {
      _activityLog.removeRange(40, _activityLog.length);
    }
  }

  Future<void> initialize() {
    if (_bootstrapFuture != null) {
      return _bootstrapFuture!;
    }
    _bootstrapFuture = _runInitialize();
    return _bootstrapFuture!;
  }

  Future<void> _runInitialize() async {
    _isBootstrapping = true;
    _linkState = BackendLinkState.checking;
    _connectionError = null;
    _safeNotify();

    try {
      final health = await healthRepository.check();
      _backendServiceName = health.service;
      _linkState = health.isHealthy ? BackendLinkState.connected : BackendLinkState.offline;

      if (!session.isAuthenticated) {
        final demoAccess = DemoAccessService(
          authRepository: authRepository,
          session: session,
        );
        final identity = await demoAccess.provisionDemoSubject();
        _subjectUserId = identity.subjectUserId;
        _appendActivity(
          'SESSION',
          'Demo session initialized',
          'Authenticated ephemeral demo subject via backend /auth/register & /auth/token.',
        );
      }

      await refreshAll();
    } catch (error) {
      _linkState = BackendLinkState.offline;
      _connectionError = error is ApiException
          ? error.message
          : 'Could not reach SAHYOG backend at $_baseUrl.';
      _appendActivity('ERROR', 'Backend connection failed', _connectionError!);
    } finally {
      _isBootstrapping = false;
      _bootstrapFuture = null;
      _safeNotify();
    }
  }

  Future<void> updateBaseUrl(String newBaseUrl) async {
    _incidentPollTimer?.cancel();
    _scenarioToken += 1;
    _isScenarioRunning = false;
    session.clear();
    _subjectUserId = null;
    _overview = null;
    _incidents = const [];
    _selectedIncident = null;
    _rebuildClient(newBaseUrl);
    await initialize();
  }

  Future<void> startFreshDemoIdentity() async {
    _incidentPollTimer?.cancel();
    _scenarioToken += 1;
    _isScenarioRunning = false;
    _activeDemoRunId = null;
    _activeIncidentId = null;
    _selectedIncident = null;
    _sessionSamples.clear();
    _buffer.reset();
    session.clear();
    _subjectUserId = null;
    _overview = null;
    _incidents = const [];
    await initialize();
  }

  Future<void> refreshAll() async {
    if (!session.isAuthenticated) {
      return;
    }
    _isRefreshing = true;
    _safeNotify();
    try {
      final overviewRes = await dashboardRepository.getOverview(
        subjectUserId: _subjectUserId,
      );
      final incidentsRes = await incidentRepository.list(
        subjectUserId: _subjectUserId,
        limit: 25,
      );
      _overview = overviewRes;
      _incidents = incidentsRes.incidents;
      if (_selectedIncident != null) {
        final match = _incidents
            .where((item) => item.incidentId == _selectedIncident!.incidentId)
            .toList();
        if (match.isNotEmpty) {
          _selectedIncident = match.first;
        }
      } else if (_incidents.isNotEmpty) {
        _selectedIncident = _incidents.first;
      }
      _linkState = BackendLinkState.connected;
      _connectionError = null;
      _lastSyncAt = DateTime.now().toUtc();
    } on ApiException catch (error) {
      if (error.type == ApiExceptionType.unauthorized) {
        session.clear();
        _connectionError = 'Session expired. Tap Retry to re-establish demo access.';
      } else {
        _connectionError = error.message;
      }
      if (error.type == ApiExceptionType.network || error.type == ApiExceptionType.timeout) {
        _linkState = BackendLinkState.offline;
      }
    } finally {
      _isRefreshing = false;
      _safeNotify();
    }
  }

  void selectIncident(IncidentResponse incident) {
    _selectedIncident = incident;
    _safeNotify();
  }

  Future<void> runScenario(SimScenario scenario) async {
    if (_isScenarioRunning) {
      return;
    }

    if (!session.isAuthenticated) {
      await initialize();
      if (!session.isAuthenticated) {
        _scenarioError = _connectionError ?? 'Backend session is not active.';
        _safeNotify();
        return;
      }
    }

    final myToken = ++_scenarioToken;
    _incidentPollTimer?.cancel();
    _isScenarioRunning = true;
    _activeScenario = scenario;
    _scenarioError = null;
    _lastDetectionStatus = null;
    _scenarioPhaseLabel = 'Creating ${scenario.toString()} demo run on backend...';
    _safeNotify();

    try {
      final previousRunId = _activeDemoRunId;
      if (previousRunId != null) {
        try {
          await demoRepository.reset(previousRunId);
          _updateHistoryStatus(previousRunId, 'RESET', _activeIncidentId);
        } catch (_) {
          // Proceed cleanly if the prior run was already closed or reset.
        }
      }

      final keyPrefix = '${scenario.toString().toLowerCase()}_${DateTime.now().millisecondsSinceEpoch}_${math.Random().nextInt(9999)}';
      final run = await demoRepository.start(
        DemoRunCreateRequest(
          scenario: scenario.toString(),
          startIdempotencyKey: 'start_$keyPrefix',
        ),
      );
      if (_disposed || myToken != _scenarioToken) return;

      _activeDemoRunId = run.demoRunId;
      _scenarioHistory.insert(
        0,
        ScenarioRunRecord(
          demoRunId: run.demoRunId,
          scenario: scenario,
          startedAt: run.startedAt,
          statusLabel: run.status,
        ),
      );
      _appendActivity(
        'RUN',
        'Started ${scenario.toString()} scenario',
        'Demo run ${run.demoRunId.substring(0, 8)}… created on backend.',
      );

      // Use Role 1's SimulatorHeartRateSource to generate the deterministic waveform,
      // then take the first 10 samples (5 baseline + 5 sustained abnormal or 10 normal)
      // aligned cleanly to the recent UTC window so persistence checks evaluate accurately.
      final simulator = SimulatorHeartRateSource(sampleInterval: const Duration(seconds: 3));
      simulator.setScenario(scenario);
      final generated = simulator.generateSamples();
      final sequence = generated.take(10).toList();
      final endTime = DateTime.now().toUtc();
      final startTime = endTime.subtract(Duration(seconds: (sequence.length - 1) * 3));

      String? createdIncidentId;

      for (var i = 0; i < sequence.length; i++) {
        if (_disposed || myToken != _scenarioToken) return;

        final sampleTime = startTime.add(Duration(seconds: i * 3));
        final sample = HrSample(ts: sampleTime, hr: sequence[i].hr);
        _scenarioPhaseLabel =
            'Streaming sample ${i + 1}/${sequence.length} (${sample.hr} bpm · SIMULATED)...';
        _safeNotify();

        final result = await readingRepository.submit(
          ReadingSubmissionRequest(
            demoRunId: run.demoRunId,
            heartRateBpm: sample.hr,
            observedAt: sample.ts,
            activityContext: 'RESTING',
            sourceRecordId: 'mobile-$keyPrefix-$i',
            ingestionIdempotencyKey: 'ingest-$keyPrefix-$i',
          ),
        );
        if (_disposed || myToken != _scenarioToken) return;

        _buffer.add(sample);
        _sessionSamples.add(sample);
        if (_sessionSamples.length > 30) {
          _sessionSamples.removeAt(0);
        }

        _lastDetectionStatus = result.detectionStatus;
        if (result.incidentId != null) {
          createdIncidentId = result.incidentId;
          _activeIncidentId = result.incidentId;
        }

        _appendActivity(
          result.detectionStatus == 'ANOMALY_DETECTED' ? 'DETECTION' : 'READING',
          'Reading ${sample.hr} bpm → ${result.detectionStatus}',
          result.incidentId != null
              ? 'Backend created incident ${result.incidentId!.substring(0, 8)}…'
              : 'Accepted by backend anomaly pipeline.',
        );

        await refreshAll();

        if (i < sequence.length - 1) {
          await Future<void>.delayed(const Duration(milliseconds: 700));
        }
      }

      if (scenario == SimScenario.normal) {
        _isScenarioRunning = false;
        _scenarioPhaseLabel = 'Normal scenario complete — 0 anomalies, 0 incidents created.';
        _updateHistoryStatus(run.demoRunId, 'COMPLETED (NORMAL)', null);
        _safeNotify();
        return;
      }

      if (createdIncidentId == null) {
        _isScenarioRunning = false;
        _scenarioPhaseLabel = 'Readings processed; no incident ID returned.';
        _safeNotify();
        return;
      }

      final detail = await incidentRepository.get(createdIncidentId);
      if (_disposed || myToken != _scenarioToken) return;
      _selectedIncident = detail;
      _updateHistoryStatus(run.demoRunId, detail.status, detail.incidentId);

      if (scenario == SimScenario.falseAlarm) {
        _scenarioPhaseLabel =
            'Verification pending — tap "I AM OK" to cancel escalation.';
      } else {
        _scenarioPhaseLabel =
            'Verification pending — waiting for backend timeout escalation...';
      }
      _safeNotify();

      _startIncidentPolling(createdIncidentId, run.demoRunId, myToken);
    } catch (error) {
      if (_disposed || myToken != _scenarioToken) return;
      _isScenarioRunning = false;
      _scenarioError = error is ApiException ? error.message : error.toString();
      _scenarioPhaseLabel = 'Scenario interrupted: $_scenarioError';
      _appendActivity('ERROR', 'Scenario error', _scenarioError!);
      _safeNotify();
    }
  }

  void _updateHistoryStatus(String runId, String statusLabel, String? incidentId) {
    final idx = _scenarioHistory.indexWhere((item) => item.demoRunId == runId);
    if (idx != -1) {
      final existing = _scenarioHistory[idx];
      _scenarioHistory[idx] = ScenarioRunRecord(
        demoRunId: existing.demoRunId,
        scenario: existing.scenario,
        startedAt: existing.startedAt,
        statusLabel: statusLabel,
        incidentId: incidentId ?? existing.incidentId,
      );
    }
  }

  void _startIncidentPolling(String incidentId, String demoRunId, int token) {
    _incidentPollTimer?.cancel();
    _incidentPollTimer = Timer.periodic(const Duration(seconds: 2), (timer) async {
      if (_disposed || token != _scenarioToken) {
        timer.cancel();
        return;
      }
      try {
        final detail = await incidentRepository.get(incidentId);
        if (_disposed || token != _scenarioToken) {
          timer.cancel();
          return;
        }
        _selectedIncident = detail;
        await refreshAll();
        _updateHistoryStatus(demoRunId, detail.status, detail.incidentId);

        if (detail.status.toUpperCase() != 'PENDING_VERIFICATION') {
          _isScenarioRunning = false;
          if (detail.status.toUpperCase() == 'ESCALATED') {
            _scenarioPhaseLabel =
                'Escalation triggered by backend timeout worker.';
            _appendActivity(
              'ESCALATION',
              'Incident escalated by backend',
              'Verification deadline expired; backend transitioned incident to ${detail.status}.',
            );
          } else {
            _scenarioPhaseLabel = 'Incident transitioned to ${detail.status}.';
          }
          timer.cancel();
          _safeNotify();
        }
      } catch (_) {
        // Keep bounded polling alive cleanly until cancelled or resolved.
      }
    });
  }

  Future<void> resetCurrentScenario() async {
    _incidentPollTimer?.cancel();
    _scenarioToken += 1;
    final runId = _activeDemoRunId;
    _isScenarioRunning = false;
    _scenarioError = null;
    _scenarioPhaseLabel = 'Resetting scenario state...';
    _safeNotify();

    if (runId != null && session.isAuthenticated) {
      try {
        await demoRepository.reset(runId);
        _updateHistoryStatus(runId, 'RESET', _activeIncidentId);
        _appendActivity('RUN', 'Demo run reset', 'Reset run ${runId.substring(0, 8)}… on backend.');
      } catch (_) {
        // Surface calmly without blocking local reset.
      }
    }
    _activeDemoRunId = null;
    _scenarioPhaseLabel = 'Ready to start a backend-verified scenario';
    _safeNotify();
  }

  Future<void> confirmIAmOk(String incidentId) async {
    if (_isVerifying) return;
    _isVerifying = true;
    _scenarioError = null;
    _safeNotify();

    try {
      final key = 'verify_${incidentId}_${DateTime.now().millisecondsSinceEpoch}';
      final updated = await verificationRepository.submit(
        incidentId: incidentId,
        request: VerificationRequest(
          idempotencyKey: key,
          requestReference: 'mobile-ui-$key',
        ),
      );
      _incidentPollTimer?.cancel();
      _isScenarioRunning = false;
      _selectedIncident = updated;
      if (_activeDemoRunId != null) {
        _updateHistoryStatus(_activeDemoRunId!, updated.status, updated.incidentId);
      }
      _scenarioPhaseLabel =
          'False alarm resolved — pending escalation cancelled by backend.';
      _appendActivity(
        'VERIFICATION',
        'Confirmed "I AM OK"',
        'Backend resolved incident ${updated.incidentId.substring(0, 8)}… as ${updated.status}.',
      );
      await refreshAll();
    } catch (error) {
      _scenarioError = error is ApiException
          ? error.message
          : 'Unable to submit verification response.';
      _appendActivity('ERROR', 'Verification failed', _scenarioError!);
    } finally {
      _isVerifying = false;
      _safeNotify();
    }
  }

  void denyLocationPermission() {
    _locationAccessState = LocationAccessState.denied;
    _locationError = null;
    _safeNotify();
  }

  Future<void> requestLocationAndFetchHospitals() async {
    if (_isLoadingLocation) return;
    _isLoadingLocation = true;
    _locationError = null;
    _safeNotify();

    try {
      final resolution = await _locationService.resolve(requestPermission: true);
      if (!resolution.isSuccess || resolution.reading == null) {
        final code = resolution.failure?.code;
        final denied =
            code == LocationFailureCode.permissionDenied ||
            code == LocationFailureCode.permissionDeniedForever ||
            code == LocationFailureCode.permissionRestricted;
        _locationAccessState =
            denied ? LocationAccessState.denied : LocationAccessState.granted;
        _locationError = denied
            ? null
            : (resolution.failure?.message ?? 'Location unavailable.');
        return;
      }

      _locationAccessState = LocationAccessState.granted;
      final reading = resolution.reading!;
      _deviceLocation = reading;

      if (session.isAuthenticated) {
        if (_subjectUserId != null) {
          try {
            _backendLocation = await locationRepository.submitUpdate(
              subjectUserId: _subjectUserId!,
              incidentId: _activeIncidentId,
              demoRunId: _activeDemoRunId,
              latitude: reading.latitude,
              longitude: reading.longitude,
              accuracyMeters: reading.accuracyMeters,
              capturedAt: reading.capturedAt,
              sourceKind: reading.sourceKind,
            );
            _appendActivity(
              'LOCATION',
              'Simulated location synced',
              'Snapshot ${reading.latitude.toStringAsFixed(4)}, ${reading.longitude.toStringAsFixed(4)} saved on backend.',
            );
          } on ApiException catch (error) {
            _locationError = 'Snapshot sync failed: ${error.message}';
          }
        }

        try {
          _nearbyHospitals = await hospitalRepository.getNearbyHospitals(
            latitude: reading.latitude,
            longitude: reading.longitude,
            limit: 5,
          );
        } on ApiException catch (error) {
          _locationError = 'Hospital lookup failed: ${error.message}';
        }
      } else {
        _locationError = 'Backend session inactive; reconnect to query seeded hospitals.';
      }
    } finally {
      _isLoadingLocation = false;
      _safeNotify();
    }
  }

  @override
  void dispose() {
    _disposed = true;
    _incidentPollTimer?.cancel();
    _ownedClient?.close();
    _ownedHealthRepo?.close();
    super.dispose();
  }
}
