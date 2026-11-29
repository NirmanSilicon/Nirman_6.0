import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sahyog_mobile/app/sahyog_controller.dart';
import 'package:sahyog_mobile/core/api/api_client.dart';
import 'package:sahyog_mobile/core/api/api_config.dart';
import 'package:sahyog_mobile/core/api/api_session.dart';
import 'package:sahyog_mobile/core/api/repositories/hospital_repository.dart';
import 'package:sahyog_mobile/core/api/repositories/location_repository.dart';
import 'package:sahyog_mobile/core/location/location_models.dart';
import 'package:sahyog_mobile/core/location/location_service.dart';
import 'package:sahyog_mobile/core/location/simulated_location_provider.dart';
import 'package:sahyog_mobile/features/location/presentation/location_screen.dart';

class _MockTransport implements ApiTransport {
  final List<String> calls = [];

  @override
  Future<ApiTransportResponse> send({
    required String method,
    required Uri uri,
    required Map<String, String> headers,
    required List<int> bodyBytes,
  }) async {
    calls.add('$method ${uri.path}');
    if (uri.path.endsWith('/hospitals/nearby')) {
      return const ApiTransportResponse(
        statusCode: 200,
        body: '''
{
  "hospitals": [
    {
      "hospital_id": "hosp-001",
      "name": "Sahyog Demo Central Hospital",
      "address": "Demo directory entry, central Pune",
      "latitude": 18.5167,
      "longitude": 73.8740,
      "distance_meters": 1250.5,
      "source_kind": "SEEDED_DEMO"
    }
  ],
  "provider": "SEEDED_DEMO_DIRECTORY",
  "disclaimer": "Seeded demonstration hospital data only.",
  "generated_at": "2026-11-28T10:00:00Z"
}
''',
      );
    }
    return const ApiTransportResponse(statusCode: 200, body: '{}');
  }

  @override
  void close() {}
}

void main() {
  testWidgets(
    'handles permission denial gracefully and loads seeded hospitals when granted',
    (tester) async {
      final transport = _MockTransport();
      final client = ApiClient(
        config: ApiConfig.fromBaseUrl('https://example.test/api/v1'),
        transport: transport,
      );
      final session = ApiSession()..setAccessToken('test-token');
      final controller = SahyogController(
        initialBaseUrl: 'https://example.test/api/v1',
        apiSession: session,
        hospitalRepository: HospitalRepository(client: client, session: session),
        locationRepository: LocationRepository(client: client, session: session),
        locationService: LocationService(
          provider: SimulatedLocationProvider(
            permissionStatus: LocationPermissionStatus.granted,
          ),
        ),
      );

      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(body: LocationHospitalsScreen(controller: controller)),
        ),
      );

      expect(find.text('Allow & Fetch Location'), findsOneWidget);
      await tester.tap(find.text('Deny'));
      await tester.pumpAndSettle();
      expect(find.textContaining('Location permission denied'), findsOneWidget);
      expect(transport.calls, isEmpty);

      await tester.tap(find.text('Grant Location Access'));
      await tester.pumpAndSettle();

      await tester.scrollUntilVisible(
        find.text('Sahyog Demo Central Hospital'),
        120,
      );
      expect(find.text('SIMULATED'), findsOneWidget);
      expect(find.text('Sahyog Demo Central Hospital'), findsOneWidget);
      await tester.scrollUntilVisible(
        find.text('Seeded demonstration hospital data only.'),
        120,
      );
      expect(
        find.text('Seeded demonstration hospital data only.'),
        findsOneWidget,
      );
      expect(transport.calls, contains('GET /api/v1/hospitals/nearby'));

      controller.dispose();
    },
  );
}
