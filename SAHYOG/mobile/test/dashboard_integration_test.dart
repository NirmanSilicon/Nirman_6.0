import 'dart:convert';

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

class _StubHealthRepository extends HealthRepository {
  _StubHealthRepository({this.healthy = true})
    : super(config: ApiConfig.fromBaseUrl('https://backend.example.test/api/v1'));

  final bool healthy;

  @override
  Future<BackendHealthStatus> check() async {
    if (!healthy) {
      throw Exception('Backend offline');
    }
    return const BackendHealthStatus(status: 'ok', service: 'sahyog-backend');
  }
}

class _MockTransport implements ApiTransport {
  final Map<String, ApiTransportResponse Function(String method, Uri uri, Object? body)>
  handlers = {};
  final List<String> calls = [];

  @override
  Future<ApiTransportResponse> send({
    required String method,
    required Uri uri,
    required Map<String, String> headers,
    required List<int> bodyBytes,
  }) async {
    calls.add('$method ${uri.path}');
    final handler = handlers[uri.path];
    if (handler != null) {
      Object? decoded;
      if (bodyBytes.isNotEmpty) {
        final raw = utf8.decode(bodyBytes);
        try {
          decoded = jsonDecode(raw);
        } catch (_) {
          decoded = raw;
        }
      }
      return handler(method, uri, decoded);
    }
    return const ApiTransportResponse(statusCode: 200, body: '{}');
  }

  @override
  void close() {}
}

void main() {
  testWidgets(
    'auto-provisions demo subject and renders flat backend overview & incidents',
    (tester) async {
      final transport = _MockTransport();
      transport.handlers['/api/v1/auth/register'] = (_, _, _) =>
          const ApiTransportResponse(
            statusCode: 201,
            body: '{"user_id":"subject-123","role":"SUBJECT"}',
          );
      transport.handlers['/api/v1/auth/token'] = (_, _, _) =>
          const ApiTransportResponse(
            statusCode: 200,
            body: '{"access_token":"real-test-jwt","token_type":"bearer"}',
          );
      transport.handlers['/api/v1/dashboard/overview'] = (_, _, _) =>
          const ApiTransportResponse(
            statusCode: 200,
            body:
                '{"subject_user_id":"subject-123","monitoring_status":"INCIDENT_ACTIVE",'
                '"latest_reading":{"reading_id":"reading-1","heart_rate_bpm":86,'
                '"observed_at":"2026-11-28T10:00:00Z","source_kind":"SIMULATED"},'
                '"active_incident":"incident-456","incident_status":"PENDING_VERIFICATION",'
                '"latest_update_at":"2026-11-28T10:00:01Z"}',
          );
      transport.handlers['/api/v1/incidents'] = (_, _, _) =>
          const ApiTransportResponse(
            statusCode: 200,
            body:
                '[{"incident_id":"incident-456","subject_user_id":"subject-123",'
                '"demo_run_id":"run-1","run_generation":1,'
                '"status":"PENDING_VERIFICATION","created_at":"2026-11-28T10:00:00Z",'
                '"updated_at":"2026-11-28T10:00:01Z","verification_deadline_at":null,"resolved_at":null}]',
          );

      final client = ApiClient(
        config: ApiConfig.fromBaseUrl('https://backend.example.test/api/v1'),
        transport: transport,
      );
      final session = ApiSession();
      final controller = SahyogController(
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
        healthRepository: _StubHealthRepository(healthy: true),
      );

      await tester.pumpWidget(SahyogApp(showSplash: false, controller: controller));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 250));

      expect(session.isAuthenticated, isTrue);
      expect(find.text('Backend Connected'), findsOneWidget);
      expect(find.text('86 bpm'), findsOneWidget);
      expect(find.text('Incident Active'), findsOneWidget);
      expect(find.text('1'), findsWidgets);
      expect(transport.calls, contains('POST /api/v1/auth/register'));
      expect(transport.calls, contains('POST /api/v1/auth/token'));
      expect(transport.calls, contains('GET /api/v1/dashboard/overview'));
      expect(transport.calls, contains('GET /api/v1/incidents'));

      controller.dispose();
    },
  );

  testWidgets('surfaces backend offline error and retry action cleanly', (
    tester,
  ) async {
    final transport = _MockTransport();
    final client = ApiClient(
      config: ApiConfig.fromBaseUrl('https://backend.example.test/api/v1'),
      transport: transport,
    );
    final session = ApiSession();
    final controller = SahyogController(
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
      healthRepository: _StubHealthRepository(healthy: false),
    );

    await tester.pumpWidget(SahyogApp(showSplash: false, controller: controller));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 250));

    expect(find.text('Backend Offline'), findsOneWidget);
    expect(find.text('Retry'), findsOneWidget);
    expect(find.text('Unavailable'), findsOneWidget);

    controller.dispose();
  });
}
