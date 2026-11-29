import 'package:flutter/foundation.dart';

import '../api/api_config.dart';

/// Resolves the backend API base URL for Android Studio development, emulators,
/// physical devices on LAN, or explicit `--dart-define=SAHYOG_API_BASE_URL=...`.
class BackendSettings {
  static String defaultDevelopmentBaseUrl() {
    const defined = String.fromEnvironment('SAHYOG_API_BASE_URL', defaultValue: '');
    if (defined.trim().isNotEmpty) {
      return ApiConfig.fromBaseUrl(defined).baseUrl;
    }

    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      // Android emulator host loopback alias. Physical devices can switch to LAN IP
      // at runtime from Profile / About -> Backend Connectivity.
      return 'http://10.0.2.2:8000/api/v1';
    }

    return 'http://127.0.0.1:8000/api/v1';
  }

  static Uri healthEndpointFor(ApiConfig config) {
    final segments = List<String>.from(config.baseUri.pathSegments)
      ..removeWhere((segment) => segment.isEmpty);
    if (segments.length >= 2 &&
        segments[segments.length - 2] == 'api' &&
        segments.last == 'v1') {
      segments.removeRange(segments.length - 2, segments.length);
    }
    segments.add('health');
    return config.baseUri.replace(pathSegments: segments);
  }
}
