import 'dart:convert';
import 'dart:io';

import '../../config/backend_settings.dart';
import '../api_config.dart';
import '../api_exception.dart';

class BackendHealthStatus {
  const BackendHealthStatus({required this.status, required this.service});

  final String status;
  final String service;

  bool get isHealthy => status.toLowerCase() == 'ok';
}

/// Checks the public FastAPI `GET /health` endpoint without credentials.
class HealthRepository {
  HealthRepository({required this.config, HttpClient? httpClient})
    : _httpClient =
          httpClient ??
          (HttpClient()..connectionTimeout = const Duration(seconds: 4));

  final ApiConfig config;
  final HttpClient _httpClient;

  Future<BackendHealthStatus> check() async {
    final uri = BackendSettings.healthEndpointFor(config);
    try {
      final request = await _httpClient.getUrl(uri);
      request.headers.set(HttpHeaders.acceptHeader, 'application/json');
      final response = await request.close().timeout(const Duration(seconds: 4));
      final body = await response.transform(utf8.decoder).join();
      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw ApiException(
          type: ApiExceptionType.server,
          statusCode: response.statusCode,
          message: 'Backend health returned HTTP ${response.statusCode}.',
        );
      }
      final decoded = jsonDecode(body);
      if (decoded is! Map<String, dynamic>) {
        throw const ApiException(
          type: ApiExceptionType.invalidResponse,
          message: 'Unexpected health payload.',
        );
      }
      return BackendHealthStatus(
        status: (decoded['status'] as String?) ?? 'unknown',
        service: (decoded['service'] as String?) ?? 'sahyog-backend',
      );
    } on ApiException {
      rethrow;
    } catch (error) {
      throw ApiException(
        type: ApiExceptionType.network,
        message: 'Backend unreachable at ${uri.host}:${uri.port}.',
        details: error.toString(),
      );
    }
  }

  void close() => _httpClient.close(force: true);
}
