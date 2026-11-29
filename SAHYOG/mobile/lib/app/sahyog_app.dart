import 'package:flutter/material.dart';

import '../core/api/api_session.dart';
import '../core/api/repositories/authentication_repository.dart';
import '../core/api/repositories/dashboard_repository.dart';
import '../core/api/repositories/demo_repository.dart';
import '../core/api/repositories/health_repository.dart';
import '../core/api/repositories/hospital_repository.dart';
import '../core/api/repositories/incident_repository.dart';
import '../core/api/repositories/location_repository.dart';
import '../core/api/repositories/reading_repository.dart';
import '../core/api/repositories/verification_repository.dart';
import '../core/location/location_service.dart';
import '../features/auth/presentation/auth_screen.dart';
import '../features/history/presentation/activity_history_screen.dart';
import '../features/home/presentation/home_screen.dart';
import '../features/incident/presentation/incident_screen.dart';
import '../features/location/presentation/location_screen.dart';
import '../features/monitoring/presentation/monitoring_screen.dart';
import '../features/profile/presentation/profile_about_screen.dart';
import '../features/splash/presentation/splash_screen.dart';
import 'sahyog_controller.dart';
import 'theme.dart';

class SahyogApp extends StatefulWidget {
  const SahyogApp({
    super.key,
    this.showSplash = true,
    this.autoInitialize = true,
    this.controller,
    this.apiSession,
    this.dashboardRepository,
    this.authenticationRepository,
    this.demoRepository,
    this.readingRepository,
    this.incidentRepository,
    this.verificationRepository,
    this.hospitalRepository,
    this.locationRepository,
    this.healthRepository,
    this.locationService,
  });

  final bool showSplash;
  final bool autoInitialize;
  final SahyogController? controller;
  final ApiSession? apiSession;
  final DashboardRepository? dashboardRepository;
  final AuthenticationRepository? authenticationRepository;
  final DemoRepository? demoRepository;
  final ReadingRepository? readingRepository;
  final IncidentRepository? incidentRepository;
  final VerificationRepository? verificationRepository;
  final HospitalRepository? hospitalRepository;
  final LocationRepository? locationRepository;
  final HealthRepository? healthRepository;
  final LocationService? locationService;

  @override
  State<SahyogApp> createState() => _SahyogAppState();
}

class _SahyogAppState extends State<SahyogApp> {
  late final SahyogController _controller;
  late final bool _ownsController;
  final GlobalKey<NavigatorState> _navigatorKey = GlobalKey<NavigatorState>();

  late bool _showingSplash;
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    _showingSplash = widget.showSplash;
    if (widget.controller != null) {
      _controller = widget.controller!;
      _ownsController = false;
    } else {
      _controller = SahyogController(
        apiSession: widget.apiSession,
        authRepository: widget.authenticationRepository,
        demoRepository: widget.demoRepository,
        readingRepository: widget.readingRepository,
        incidentRepository: widget.incidentRepository,
        verificationRepository: widget.verificationRepository,
        dashboardRepository: widget.dashboardRepository,
        hospitalRepository: widget.hospitalRepository,
        locationRepository: widget.locationRepository,
        healthRepository: widget.healthRepository,
        locationService: widget.locationService,
      );
      _ownsController = true;
    }

    if (widget.autoInitialize) {
      _controller.initialize();
    }
  }

  @override
  void dispose() {
    if (_ownsController) {
      _controller.dispose();
    }
    super.dispose();
  }

  void _openHistory() {
    _navigatorKey.currentState?.push(
      MaterialPageRoute<void>(
        builder: (context) => ActivityHistoryScreen(controller: _controller),
      ),
    );
  }

  void _openAuth() {
    _navigatorKey.currentState?.push(
      MaterialPageRoute<void>(
        builder: (context) => AuthScreen(
          authRepository: _controller.authRepository,
          session: _controller.session,
          onAuthenticated: () => _controller.refreshAll(),
        ),
      ),
    );
  }

  static const _titles = [
    'SAHYOG',
    'Live Monitoring',
    'Incidents',
    'Location & Hospitals',
    'Profile & About',
  ];

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      navigatorKey: _navigatorKey,
      title: 'SAHYOG',
      debugShowCheckedModeBanner: false,
      theme: SahyogTheme.light(),
      home: AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        child: _showingSplash
            ? SplashScreen(
                onFinished: () {
                  if (mounted) {
                    setState(() => _showingSplash = false);
                  }
                },
              )
            : PopScope(
                canPop: _currentIndex == 0,
                onPopInvokedWithResult: (didPop, _) {
                  if (!didPop && _currentIndex != 0) {
                    setState(() => _currentIndex = 0);
                  }
                },
                child: ListenableBuilder(
                  listenable: _controller,
                  builder: (context, _) {
                    final activeCount = _controller.activeIncidentCount;
                    return Scaffold(
                      appBar: AppBar(
                        title: Text(_titles[_currentIndex]),
                        actions: [
                          IconButton(
                            tooltip: 'Activity History',
                            onPressed: _openHistory,
                            icon: const Icon(Icons.history),
                          ),
                          IconButton(
                            tooltip: 'Refresh',
                            onPressed: _controller.isRefreshing
                                ? null
                                : _controller.refreshAll,
                            icon: const Icon(Icons.refresh),
                          ),
                        ],
                      ),
                      body: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 220),
                        child: KeyedSubtree(
                          key: ValueKey(_currentIndex),
                          child: switch (_currentIndex) {
                            0 => HomeScreen(
                                controller: _controller,
                                onNavigateTab: (index) =>
                                    setState(() => _currentIndex = index),
                                onOpenHistory: _openHistory,
                              ),
                            1 => MonitoringScreen(controller: _controller),
                            2 => IncidentScreen(controller: _controller),
                            3 => LocationHospitalsScreen(controller: _controller),
                            _ => ProfileAboutScreen(
                                controller: _controller,
                                onOpenHistory: _openHistory,
                                onOpenAuth: _openAuth,
                              ),
                          },
                        ),
                      ),
                      bottomNavigationBar: MediaQuery(
                        data: MediaQuery.of(context).copyWith(
                          textScaler: TextScaler.linear(
                            MediaQuery.textScalerOf(context)
                                .scale(1.0)
                                .clamp(1.0, 1.15),
                          ),
                        ),
                        child: NavigationBar(
                          selectedIndex: _currentIndex,
                          onDestinationSelected: (index) =>
                              setState(() => _currentIndex = index),
                          destinations: [
                            const NavigationDestination(
                              icon: Icon(Icons.home_outlined),
                              selectedIcon: Icon(Icons.home),
                              label: 'Home',
                            ),
                            const NavigationDestination(
                              icon: Icon(Icons.monitor_heart_outlined),
                              selectedIcon: Icon(Icons.monitor_heart),
                              label: 'Monitor',
                            ),
                            NavigationDestination(
                              icon: Badge(
                                isLabelVisible: activeCount > 0,
                                label: Text('$activeCount'),
                                child: const Icon(Icons.warning_amber_outlined),
                              ),
                              selectedIcon: Badge(
                                isLabelVisible: activeCount > 0,
                                label: Text('$activeCount'),
                                child: const Icon(Icons.warning_amber),
                              ),
                              label: 'Incidents',
                            ),
                            const NavigationDestination(
                              icon: Icon(Icons.location_on_outlined),
                              selectedIcon: Icon(Icons.location_on),
                              label: 'Location',
                            ),
                            const NavigationDestination(
                              icon: Icon(Icons.info_outline),
                              selectedIcon: Icon(Icons.info),
                              label: 'About',
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
              ),
      ),
    );
  }
}
