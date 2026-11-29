import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:sahyog_mobile/core/api/api_client.dart';
import 'package:sahyog_mobile/core/api/api_config.dart';
import 'package:sahyog_mobile/core/api/api_exception.dart';
import 'package:sahyog_mobile/core/api/api_session.dart';
import 'package:sahyog_mobile/core/api/repositories/location_repository.dart';

class _RequestRecord {
  const _RequestRecord(this.method, this.uri, this.headers, this.body);

  final String method;
  final Uri uri;
  final Map<String, String> headers;
  final String body;
}

class _RecordingTransport implements ApiTransport {
  final requests = <_RequestRecord>[];
  ApiTransportResponse response = const ApiTransportResponse(
    statusCode: 200,
    body: '{}',
  );

  @override
  Future<ApiTransportResponse> send({
    required String method,
    required Uri uri,
    required Map<String, String> headers,
    required List<int> bodyBytes,
  }) async {
    requests.add(
      _RequestRecord(method, uri, Map.of(headers), utf8.decode(bodyBytes)),
    );
    return response;
  }

  @override
  void close() {}
}

Map<String, dynamic> _snapshotJson() => {
  'location_snapshot_id': 'snapshot-1',
  'subject_user_id': 'subject-1',
  'incident_id': null,
  'demo_run_id': 'run-1',
  'latitude': 18.5204,
  'longitude': 73.8567,
  'accuracy_meters': 12.5,
  'captured_at': '2026-11-29T10:00:00Z',
  'received_at': '2026-11-29T10:00:01Z',
  'source_kind': 'SIMULATED',
  'is_stale': false,
  'stale_after_seconds': 60,
};

void main() {
  group('LocationRepository protected routes', () {
    late _RecordingTransport transport;
    late ApiClient client;
    late ApiSession session;
    late LocationRepository repository;

    setUp(() {
      transport = _RecordingTransport();
      client = ApiClient(
        config: ApiConfig.fromBaseUrl('https://api.example.test/api/v1'),
        transport: transport,
      );
      session = ApiSession();
      repository = LocationRepository(client: client, session: session);
    });

    tearDown(() => client.close());

    test(
      'submits a simulated update with the authenticated subject token',
      () async {
        transport.response = ApiTransportResponse(
          statusCode: 201,
          body: jsonEncode(_snapshotJson()),
        );
        session.setAccessToken('location-token');

        await repository.submitUpdate(
          subjectUserId: 'subject-1',
          latitude: 18.5204,
          longitude: 73.8567,
          demoRunId: 'run-1',
        );

        expect(transport.requests, hasLength(1));
        final request = transport.requests.single;
        expect(request.method, 'POST');
        expect(request.uri.path, '/api/v1/location/updates');
        expect(request.headers['Authorization'], 'Bearer location-token');
        final body = jsonDecode(request.body) as Map<String, dynamic>;
        expect(body['subject_user_id'], 'subject-1');
        expect(body['demo_run_id'], 'run-1');
        expect(body['source_kind'], 'SIMULATED');
      },
    );

    test('reads the latest snapshot with the authenticated token', () async {
      transport.response = ApiTransportResponse(
        statusCode: 200,
        body: jsonEncode(_snapshotJson()),
      );
      session.setAccessToken('caregiver-token');

      await repository.getLatest(subjectUserId: 'subject-1');

      expect(transport.requests, hasLength(1));
      final request = transport.requests.single;
      expect(request.method, 'GET');
      expect(request.uri.path, '/api/v1/location/latest');
      expect(request.uri.queryParameters['subject_user_id'], 'subject-1');
      expect(request.headers['Authorization'], 'Bearer caregiver-token');
    });

    test('fails locally before sending an unauthenticated request', () async {
      expect(
        repository.getLatest(subjectUserId: 'subject-1'),
        throwsA(isA<ApiException>()),
      );
      expect(transport.requests, isEmpty);
    });
  });
}
