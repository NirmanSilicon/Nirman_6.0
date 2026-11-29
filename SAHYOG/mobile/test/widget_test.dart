import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sahyog_mobile/app/sahyog_app.dart';
import 'package:sahyog_mobile/app/sahyog_controller.dart';
import 'package:sahyog_mobile/core/api/api_client.dart';
import 'package:sahyog_mobile/core/api/api_config.dart';
import 'package:sahyog_mobile/core/api/api_session.dart';
import 'package:sahyog_mobile/core/api/repositories/authentication_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/dashboard_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/demo_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/health_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/hospital_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/incident_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/location_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/reading_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/verification_repository.dart';
import 'package:sahyog_mobile/features/monitoring/domain/sim_scenario.dart';

class _StubHealthRepository extends HealthRepository {
  _StubHealthRepository()
    : super(config: ApiConfig.fromBaseUrl('https://backend.example.test/api/v1'));

  @override
  Future<BackendHealthStatus> check() async =>
      const BackendHealthStatus(status: 'ok', service: 'sahyog-backend');
}

class _ScenarioMockTransport implements ApiTransport {
  String incidentStatus = 'PENDING_VERIFICATION';
  final List<String> calls = [];
  int readingCounter = 0;

  @override
  Future<ApiTransportResponse> send({
    required String method,
    required Uri uri,
    required Map<String, String> headers,
    required List<int> bodyBytes,
  }) async {
    calls.add('$method ${uri.path}');
    if (uri.path.endsWith('/auth/register')) {
      return const ApiTransportResponse(
        statusCode: 201,
        body: '{"user_id":"subj-1","role":"SUBJECT"}',
      );
    }
    if (uri.path.endsWith('/auth/token')) {
      return const ApiTransportResponse(
        statusCode: 200,
        body: '{"access_token":"test-jwt","token_type":"bearer"}',
      );
    }
    if (uri.path.endsWith('/reset')) {
      return ApiTransportResponse(
        statusCode: 200,
        body:
            '{"demo_run_id":"run-abc12345","subject_user_id":"subj-1","scenario":"FALSE_ALARM",'
            '"status":"RESET","outcome":null,"current_generation":2,'
            '"started_at":"${DateTime.now().toUtc().toIso8601String()}","completed_at":null,'
            '"reset_at":"${DateTime.now().toUtc().toIso8601String()}"}',
      );
    }
    if (uri.path.endsWith('/demo/runs')) {
      return ApiTransportResponse(
        statusCode: 201,
        body:
            '{"demo_run_id":"run-abc12345","subject_user_id":"subj-1","scenario":"FALSE_ALARM",'
            '"status":"RUNNING","outcome":null,"current_generation":1,'
            '"started_at":"${DateTime.now().toUtc().toIso8601String()}","completed_at":null,"reset_at":null}',
      );
    }
    if (uri.path.endsWith('/readings')) {
      readingCounter += 1;
      final isAnomaly = readingCounter >= 10;
      return ApiTransportResponse(
        statusCode: 202,
        body:
            '{"reading_id":"read-$readingCounter","demo_run_id":"run-abc12345","accepted":true,'
            '"detection_status":"${isAnomaly ? 'ANOMALY_DETECTED' : 'NORMAL'}",'
            '"anomaly_event_id":${isAnomaly ? '"anom-1"' : 'null'},'
            '"incident_id":${isAnomaly ? '"inc-12345678"' : 'null'}}',
      );
    }
    if (uri.path.endsWith('/incidents/inc-12345678/verification')) {
      incidentStatus = 'RESOLVED_FALSE_ALARM';
      return ApiTransportResponse(
        statusCode: 200,
        body:
            '{"incident_id":"inc-12345678","subject_user_id":"subj-1","demo_run_id":"run-abc12345",'
            '"run_generation":1,"status":"RESOLVED_FALSE_ALARM","created_at":"2026-11-28T10:00:00Z",'
            '"updated_at":"2026-11-28T10:00:10Z","verification_deadline_at":null,"resolved_at":"2026-11-28T10:00:10Z"}',
      );
    }
    if (uri.path.endsWith('/incidents/inc-12345678')) {
      return ApiTransportResponse(
        statusCode: 200,
        body:
            '{"incident_id":"inc-12345678","subject_user_id":"subj-1","demo_run_id":"run-abc12345",'
            '"run_generation":1,"status":"$incidentStatus","created_at":"2026-11-28T10:00:00Z",'
            '"updated_at":"2026-11-28T10:00:05Z","verification_deadline_at":"2026-11-28T10:05:00Z","resolved_at":null}',
      );
    }
    if (uri.path.endsWith('/incidents')) {
      if (readingCounter < 10) {
        return const ApiTransportResponse(statusCode: 200, body: '[]');
      }
      return ApiTransportResponse(
        statusCode: 200,
        body:
            '[{"incident_id":"inc-12345678","subject_user_id":"subj-1","demo_run_id":"run-abc12345",'
            '"run_generation":1,"status":"$incidentStatus","created_at":"2026-11-28T10:00:00Z",'
            '"updated_at":"2026-11-28T10:00:05Z","verification_deadline_at":null,"resolved_at":null}]',
      );
    }
    if (uri.path.endsWith('/dashboard/overview')) {
      return const ApiTransportResponse(
        statusCode: 200,
        body:
            '{"subject_user_id":"subj-1","monitoring_status":"NORMAL","latest_reading":null,'
            '"active_incident":null,"incident_status":null,"latest_update_at":null}',
      );
    }
    return const ApiTransportResponse(statusCode: 200, body: '{}');
  }

  @override
  void close() {}
}

SahyogController _createTestController(_ScenarioMockTransport transport) {
  final client = ApiClient(
    config: ApiConfig.fromBaseUrl('https://backend.example.test/api/v1'),
    transport: transport,
  );
  final session = ApiSession();
  return SahyogController(
    initialBaseUrl: 'https://backend.example.test/api/v1',
    apiSession: session,
    authRepository: AuthenticationRepository(client: client, session: session),
    demoRepository: DemoRepository(client: client, session: session),
    readingRepository: ReadingRepository(client: client, session: session),
    incidentRepository: IncidentRepository(client: client, session: session),
    verificationRepository: VerificationRepository(client: client, session: session),
    dashboardRepository: DashboardRepository(client: client, session: session),
    hospitalRepository: HospitalRepository(client: client, session: session),
    locationRepository: LocationRepository(client: client, session: session),
    healthRepository: _StubHealthRepository(),
  );
}

void main() {
  Finder verticalScrollable() => find.byWidgetPredicate(
    (widget) =>
        widget is Scrollable &&
        widget.axisDirection == AxisDirection.down &&
        widget.physics is! NeverScrollableScrollPhysics,
  );

  testWidgets('displays animated splash screen then enters Home without login barrier', (
    tester,
  ) async {
    final transport = _ScenarioMockTransport();
    final controller = _createTestController(transport);

    await tester.pumpWidget(SahyogApp(showSplash: true, controller: controller));
    expect(find.text('SAHYOG'), findsOneWidget);
    expect(find.text('Detect. Verify. Respond.'), findsOneWidget);

    await tester.pump(const Duration(milliseconds: 1500));
    await tester.pump(const Duration(milliseconds: 400));

    expect(find.text('SAHYOG Care Console'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Quick Actions'),
      200,
      scrollable: verticalScrollable(),
    );
    expect(find.text('Quick Actions'), findsOneWidget);
    controller.dispose();
  });

  testWidgets('navigates across all 5 tabs and opens Activity History and About', (
    tester,
  ) async {
    final transport = _ScenarioMockTransport();
    final controller = _createTestController(transport);

    await tester.pumpWidget(SahyogApp(showSplash: false, controller: controller));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    await tester.tap(find.text('Monitor'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Live Monitoring'), findsOneWidget);
    expect(find.text('SIMULATED DEMO DATA'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Normal Scenario'),
      200,
      scrollable: verticalScrollable(),
    );
    expect(find.text('Normal Scenario'), findsOneWidget);

    await tester.tap(find.text('Incidents'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('No matching incidents'), findsOneWidget);

    await tester.tap(find.text('Location'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Allow & Fetch Location'), findsOneWidget);

    await tester.tap(find.text('About'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));
    expect(find.text('Backend Connectivity'), findsOneWidget);
    expect(find.text('Emergency Workflow'), findsOneWidget);

    await tester.scrollUntilVisible(
      find.text('Activity History'),
      200,
      scrollable: verticalScrollable(),
    );
    await tester.tap(find.text('Activity History'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 350));
    expect(find.text('Activity & History'), findsOneWidget);

    controller.dispose();
  });

  testWidgets('runs FALSE_ALARM scenario and resolves incident via backend I AM OK', (
    tester,
  ) async {
    final transport = _ScenarioMockTransport();
    final controller = _createTestController(transport);

    await tester.pumpWidget(SahyogApp(showSplash: false, controller: controller));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    await tester.runAsync(() async {
      await controller.runScenario(SimScenario.falseAlarm);
    });
    await tester.pump(const Duration(milliseconds: 300));

    await tester.tap(find.text('Incidents'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    await tester.scrollUntilVisible(
      find.text('I AM OK — Cancel Pending Escalation'),
      200,
      scrollable: verticalScrollable(),
    );
    await tester.ensureVisible(
      find.text('I AM OK — Cancel Pending Escalation'),
    );
    await tester.pump();
    expect(find.text('1. Anomaly Detected'), findsOneWidget);
    expect(find.text('2. Pending Verification'), findsOneWidget);
    expect(find.text('I AM OK — Cancel Pending Escalation'), findsOneWidget);

    await tester.tap(find.text('I AM OK — Cancel Pending Escalation'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 300));

    expect(
      transport.calls,
      contains('POST /api/v1/incidents/inc-12345678/verification'),
    );
    expect(find.text('3. Resolved (False Alarm)'), findsOneWidget);

    controller.dispose();
  });

  testWidgets('handles narrow, tablet, and scaled text layouts cleanly', (
    tester,
  ) async {
    final transport = _ScenarioMockTransport();
    final controller = _createTestController(transport);

    for (final size in const [
      Size(360, 720),
      Size(412, 915),
      Size(800, 1200),
    ]) {
      tester.view.physicalSize = size;
      tester.view.devicePixelRatio = 1.0;

      await tester.pumpWidget(
        MediaQuery(
          data: const MediaQueryData(textScaler: TextScaler.linear(1.25)),
          child: SahyogApp(showSplash: false, controller: controller),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(tester.takeException(), isNull);
    }

    tester.view.resetPhysicalSize();
    tester.view.resetDevicePixelRatio();
    controller.dispose();
  });
}
