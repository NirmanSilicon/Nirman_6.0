import 'package:flutter/material.dart';

import '../../../app/sahyog_controller.dart';
import '../../../app/theme.dart';
import '../../../shared/widgets/sahyog_brand.dart';
import '../../monitoring/domain/sim_scenario.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({
    super.key,
    required this.controller,
    required this.onNavigateTab,
    required this.onOpenHistory,
  });

  final SahyogController controller;
  final ValueChanged<int> onNavigateTab;
  final VoidCallback onOpenHistory;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final overview = controller.overview;
        final monitoringStatus = overview?.monitoringStatus ?? 'IDLE';
        final latestBpm = overview?.latestReading?.heartRateBpm ??
            (controller.sessionSamples.isNotEmpty
                ? controller.sessionSamples.last.hr
                : null);

        final isEscalated = monitoringStatus.toUpperCase() == 'INCIDENT_ACTIVE' ||
            controller.incidents.any((i) => i.status.toUpperCase() == 'ESCALATED');
        final isPendingVerification = controller.activeVerificationIncident != null;

        final bannerColor = isEscalated
            ? SahyogColors.danger
            : isPendingVerification
                ? SahyogColors.warning
                : SahyogColors.teal;
        final bannerSoft = isEscalated
            ? SahyogColors.dangerSoft
            : isPendingVerification
                ? SahyogColors.warningSoft
                : SahyogColors.tealSoft;
        final bannerTitle = isEscalated
            ? 'Critical Incident Active'
            : isPendingVerification
                ? 'Verification Pending'
                : controller.linkState == BackendLinkState.offline
                    ? 'Backend Disconnected'
                    : 'Monitoring Normal';
        final bannerSubtitle = isEscalated
            ? 'Backend escalated an unverified anomaly. Inspect Incidents immediately.'
            : isPendingVerification
                ? 'An unusual reading pattern triggered verification. Confirm safety if okay.'
                : controller.linkState == BackendLinkState.offline
                    ? controller.connectionError ?? 'Check backend connectivity in About settings.'
                    : 'No active emergency reported. Simulated prototype ready.';

        return RefreshIndicator(
          onRefresh: controller.refreshAll,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
            children: [
              // Welcome Hero Card
              Container(
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [SahyogColors.navy950, SahyogColors.navy800],
                  ),
                  borderRadius: BorderRadius.circular(20),
                ),
                padding: const EdgeInsets.all(20),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const SahyogLogoMark(size: 42),
                        const SizedBox(width: 12),
                        const Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'SAHYOG Care Console',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 18,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                'Protecting independent living · Detect. Verify. Respond.',
                                style: TextStyle(
                                  color: Color(0xFF94A3B8),
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        StatusPill(
                          label: controller.linkState == BackendLinkState.connected
                              ? 'Backend Connected'
                              : controller.linkState == BackendLinkState.checking
                                  ? 'Connecting API...'
                                  : 'Backend Offline',
                          foreground: controller.linkState == BackendLinkState.connected
                              ? SahyogColors.navy950
                              : Colors.white,
                          background: controller.linkState == BackendLinkState.connected
                              ? SahyogColors.tealBright
                              : SahyogColors.danger,
                          icon: controller.linkState == BackendLinkState.connected
                              ? Icons.cloud_done_outlined
                              : Icons.cloud_off_outlined,
                        ),
                        const StatusPill(
                          label: 'SIMULATED PROTOTYPE',
                          foreground: Colors.white,
                          background: Color(0x33FFFFFF),
                          icon: Icons.science_outlined,
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 14),

              // Connection Error Retry Banner if offline
              if (controller.linkState == BackendLinkState.offline) ...[
                Card(
                  color: SahyogColors.dangerSoft,
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Row(
                      children: [
                        const Icon(Icons.wifi_off, color: SahyogColors.danger),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            controller.connectionError ??
                                'Unable to reach SAHYOG backend.',
                            style: const TextStyle(
                              color: Color(0xFF7F1D1D),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        TextButton(
                          onPressed: controller.initialize,
                          child: const Text('Retry'),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),
              ],

              // Monitoring State Banner
              Container(
                decoration: BoxDecoration(
                  color: bannerSoft,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: bannerColor.withValues(alpha: 0.4)),
                ),
                padding: const EdgeInsets.all(15),
                child: Row(
                  children: [
                    LivePulseDot(
                      color: bannerColor,
                      animate: controller.linkState == BackendLinkState.connected,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            bannerTitle,
                            style: TextStyle(
                              color: bannerColor,
                              fontWeight: FontWeight.w800,
                              fontSize: 15,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            bannerSubtitle,
                            style: const TextStyle(
                              fontSize: 12.5,
                              color: SahyogColors.ink,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 14),

              // 2x2 Metric Grid
              LayoutBuilder(
                builder: (context, constraints) {
                  final textScale = MediaQuery.textScalerOf(context).scale(1.0);
                  final isNarrow = constraints.maxWidth < 360 ||
                      (constraints.maxWidth < 400 && textScale > 1.15);
                  final crossAxisCount = isNarrow ? 1 : 2;
                  return GridView(
                    gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: crossAxisCount,
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 12,
                      mainAxisExtent: isNarrow ? 108 : (textScale > 1.1 ? 132 : 116),
                    ),
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    children: [
                      _MetricTile(
                        label: 'Monitoring Status',
                        value: monitoringStatus == 'INCIDENT_ACTIVE'
                            ? 'Incident Active'
                            : monitoringStatus,
                        hint: 'Backend overview',
                        icon: Icons.monitor_heart_outlined,
                        accent: bannerColor,
                      ),
                      _MetricTile(
                        label: 'Latest Heart Rate',
                        value: latestBpm != null ? '$latestBpm bpm' : 'Unavailable',
                        hint: latestBpm != null ? 'SIMULATED' : 'No reading yet',
                        icon: Icons.favorite_outline,
                        accent: SahyogColors.cyan,
                      ),
                      _MetricTile(
                        label: 'Active Incidents',
                        value: '${controller.activeIncidentCount}',
                        hint: 'Pending or escalated',
                        icon: Icons.warning_amber_rounded,
                        accent: controller.activeIncidentCount > 0
                            ? SahyogColors.danger
                            : SahyogColors.teal,
                      ),
                      _MetricTile(
                        label: 'Resolved Incidents',
                        value: '${controller.resolvedIncidentCount}',
                        hint: 'False alarms / closed',
                        icon: Icons.verified_outlined,
                        accent: SahyogColors.teal,
                      ),
                    ],
                  );
                },
              ),

              const SizedBox(height: 18),

              // Quick Actions
              const Text(
                'Quick Actions',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  FilledButton.icon(
                    onPressed: () {
                      onNavigateTab(1);
                      controller.runScenario(SimScenario.normal);
                    },
                    icon: const Icon(Icons.play_arrow_rounded, size: 18),
                    label: const Text('Normal Demo'),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: () {
                      onNavigateTab(1);
                      controller.runScenario(SimScenario.trueAnomaly);
                    },
                    icon: const Icon(Icons.notification_important_outlined, size: 18),
                    label: const Text('True Anomaly'),
                  ),
                  FilledButton.tonalIcon(
                    onPressed: () {
                      onNavigateTab(1);
                      controller.runScenario(SimScenario.falseAlarm);
                    },
                    icon: const Icon(Icons.check_circle_outline, size: 18),
                    label: const Text('False Alarm'),
                  ),
                  OutlinedButton.icon(
                    onPressed: () => onNavigateTab(3),
                    icon: const Icon(Icons.location_on_outlined, size: 18),
                    label: const Text('Location & Hospitals'),
                  ),
                ],
              ),

              const SizedBox(height: 20),

              // Recent Activity Section
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Expanded(
                    child: Text(
                      'Recent Activity',
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                    ),
                  ),
                  TextButton.icon(
                    onPressed: onOpenHistory,
                    icon: const Icon(Icons.history, size: 17),
                    label: const Text('Full History'),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              if (controller.activityLog.isEmpty)
                const Card(
                  child: Padding(
                    padding: EdgeInsets.all(16),
                    child: Text(
                      'No monitoring events recorded yet in this session. Start any scenario in Live Monitoring to view backend events.',
                      style: TextStyle(color: SahyogColors.inkMuted),
                    ),
                  ),
                )
              else
                ...controller.activityLog.take(4).map(
                      (entry) => Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Card(
                          child: ListTile(
                            leading: CircleAvatar(
                              backgroundColor: SahyogColors.surfaceAlt,
                              foregroundColor: SahyogColors.navy800,
                              child: Text(
                                entry.category.substring(0, 1),
                                style: const TextStyle(fontWeight: FontWeight.w800),
                              ),
                            ),
                            title: Text(
                              entry.title,
                              style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13.5),
                            ),
                            subtitle: Text(
                              entry.detail,
                              style: const TextStyle(fontSize: 12),
                            ),
                          ),
                        ),
                      ),
                    ),
            ],
          ),
        );
      },
    );
  }
}

class _MetricTile extends StatelessWidget {
  const _MetricTile({
    required this.label,
    required this.value,
    required this.hint,
    required this.icon,
    required this.accent,
  });

  final String label;
  final String value;
  final String hint;
  final IconData icon;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: SahyogColors.inkMuted,
                    ),
                  ),
                ),
                Icon(icon, size: 18, color: accent),
              ],
            ),
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: SahyogColors.ink,
              ),
            ),
            Text(
              hint,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 11, color: SahyogColors.inkMuted),
            ),
          ],
        ),
      ),
    );
  }
}
