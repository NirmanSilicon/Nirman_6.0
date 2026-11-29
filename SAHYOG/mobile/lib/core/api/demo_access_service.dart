import 'dart:math' as math;

import 'api_session.dart';
import 'models/auth_models.dart';
import 'repositories/authentication_repository.dart';

class DemoAccessIdentity {
  const DemoAccessIdentity({required this.subjectUserId});

  final String subjectUserId;
}

/// Provisions a legitimate ephemeral SUBJECT session using the backend's public
/// registration and OAuth2 token routes. Secrets are generated at runtime using
/// [Random.secure] and kept strictly in memory inside [ApiSession].
class DemoAccessService {
  DemoAccessService({
    required this.authRepository,
    required this.session,
  });

  final AuthenticationRepository authRepository;
  final ApiSession session;

  String _randomTokenString(int bytesLength) {
    final random = math.Random.secure();
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    return List<String>.generate(
      bytesLength,
      (_) => chars[random.nextInt(chars.length)],
    ).join();
  }

  Future<DemoAccessIdentity> provisionDemoSubject() async {
    final tag = _randomTokenString(12);
    final identifier = 'mobile-demo-$tag@sahyog.test';
    final oneTimeSecret = 'Sahyog-${_randomTokenString(16)}';

    final registered = await authRepository.register(
      RegistrationRequest(
        loginIdentifier: identifier,
        password: oneTimeSecret,
        role: 'SUBJECT',
      ),
    );
    await authRepository.login(username: identifier, password: oneTimeSecret);
    return DemoAccessIdentity(subjectUserId: registered.userId);
  }
}
