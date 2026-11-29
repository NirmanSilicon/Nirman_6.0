import 'package:flutter/material.dart';
import '../core/api/api_client.dart';
import '../core/api/api_config.dart';
import '../core/api/api_exception.dart';
import '../core/api/api_session.dart';
import '../core/api/repositories/authentication_repository.dart';
import '../core/api/repositories/authorization_repository.dart';
import '../features/auth/presentation/auth_screen.dart';
import '../features/monitoring/presentation/monitoring_screen.dart';
import '../features/monitoring/presentation/preview_session_controller.dart';
import '../features/verification/presentation/verification_screen.dart';
import '../features/incident/presentation/incident_screen.dart';

class SahyogApp extends StatefulWidget {
  const SahyogApp({
    super.key,
    this.apiSession,
    this.authenticationRepository,
    this.authorizationRepository,
  });

  final ApiSession? apiSession;
  final AuthenticationRepository? authenticationRepository;
  final AuthorizationRepository? authorizationRepository;

  @override
  State<SahyogApp> createState() => _SahyogAppState();
}

class _SahyogAppState extends State<SahyogApp> {
  int _currentIndex = 0;
  late final PreviewSessionController _previewController;
  late final ApiSession _apiSession;
  ApiClient? _ownedApiClient;
  AuthenticationRepository? _authRepository;
  AuthorizationRepository? _authorizationRepository;
  bool _verificationAcknowledged = false;

  AuthorizationRepository? get authorizationRepository =>
      _authorizationRepository;

  @override
  void initState() {
    super.initState();
    _apiSession = widget.apiSession ?? ApiSession();
    try {
      _ownedApiClient = ApiClient(config: ApiConfig.fromEnvironment());
      _authRepository =
          widget.authenticationRepository ??
          AuthenticationRepository(
            client: _ownedApiClient!,
            session: _apiSession,
          );
      _authorizationRepository =
          widget.authorizationRepository ??
          AuthorizationRepository(
            client: _ownedApiClient!,
            session: _apiSession,
          );
    } on ApiException {
      _authRepository = widget.authenticationRepository;
      _authorizationRepository = widget.authorizationRepository;
    }
    _previewController = PreviewSessionController(
      duration: const Duration(seconds: 60),
    );
  }

  @override
  void dispose() {
    _previewController.dispose();
    _ownedApiClient?.close();
    super.dispose();
  }

  void _onAcknowledgeVerification() {
    setState(() {
      _verificationAcknowledged = true;
    });
  }

  void _openAuthScreen(BuildContext context) {
    if (_authRepository == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'API configuration unavailable. Provide SAHYOG_API_BASE_URL to authenticate.',
          ),
        ),
      );
      return;
    }
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (context) => AuthScreen(
          authRepository: _authRepository!,
          session: _apiSession,
          onAuthenticated: () => setState(() {}),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'SAHYOG',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF006688),
          brightness: Brightness.light,
        ),
      ),
      home: Builder(
        builder: (scaffoldContext) => Scaffold(
          appBar: AppBar(
            title: const Text('SAHYOG'),
            elevation: 1,
            actions: [
              IconButton(
                tooltip: _apiSession.isAuthenticated
                    ? 'Account (Signed in)'
                    : 'Sign in / Register',
                icon: Icon(
                  _apiSession.isAuthenticated
                      ? Icons.verified_user
                      : Icons.person_outline,
                ),
                onPressed: () => _openAuthScreen(scaffoldContext),
              ),
            ],
          ),
          body: switch (_currentIndex) {
            0 => MonitoringScreen(controller: _previewController),
            1 => VerificationScreen(
                acknowledged: _verificationAcknowledged,
                onAcknowledge: _onAcknowledgeVerification,
              ),
            _ => const IncidentScreen(),
          },
          bottomNavigationBar: NavigationBar(
            selectedIndex: _currentIndex,
            onDestinationSelected: (index) {
              setState(() {
                _currentIndex = index;
              });
            },
            destinations: const [
              NavigationDestination(
                icon: Icon(Icons.monitor_heart_outlined),
                selectedIcon: Icon(Icons.monitor_heart),
                label: 'Monitor',
              ),
              NavigationDestination(
                icon: Icon(Icons.verified_outlined),
                selectedIcon: Icon(Icons.verified),
                label: 'Verify',
              ),
              NavigationDestination(
                icon: Icon(Icons.warning_amber_outlined),
                selectedIcon: Icon(Icons.warning_amber),
                label: 'Incident',
              ),
            ],
          ),
        ),
      ),
    );
  }
}
