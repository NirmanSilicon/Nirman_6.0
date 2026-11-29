import 'package:flutter/material.dart';

import '../../../app/sahyog_controller.dart';
import '../../../app/theme.dart';
import '../../../shared/widgets/sahyog_brand.dart';
import '../domain/sim_scenario.dart';

class MonitoringScreen extends StatelessWidget {
  const MonitoringScreen({super.key, required this.controller});

  final SahyogController controller;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final samples = controller.sessionSamples;
        final latestSample = samples.isNotEmpty ? samples.last : null;
        final overviewReading = controller.overview?.latestReading;
        final displayBpm = latestSample?.hr ?? overviewReading?.heartRateBpm;
        final pendingIncident = controller.activeVerificationIncident;

        return RefreshIndicator(
          onRefresh: controller.refreshAll,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
            children: [
              // Simulated & Connectivity Banner
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          LivePulseDot(
                            color: controller.isScenarioRunning
                                ? SahyogColors.warning
                                : SahyogColors.teal,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              controller.scenarioPhaseLabel,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 13.5,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 8,
                        runSpacing: 6,
                        children: [
                          const StatusPill(
                            label: 'SIMULATED DEMO DATA',
                            foreground: SahyogColors.navy950,
                            background: SahyogColors.cyanSoft,
                            icon: Icons.sensors_off_outlined,
                          ),
                          StatusPill(
                            label: controller.lastDetectionStatus ?? 'Detector Idle',
                            foreground: controller.lastDetectionStatus == 'ANOMALY_DETECTED'
                                ? SahyogColors.danger
                                : SahyogColors.teal,
                            background: controller.lastDetectionStatus == 'ANOMALY_DETECTED'
                                ? SahyogColors.dangerSoft
                                : SahyogColors.tealSoft,
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'No physical smartwatch is connected. Readings are generated deterministically and evaluated exclusively by the backend Python detector.',
                        style: TextStyle(fontSize: 12, color: SahyogColors.inkMuted),
                      ),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 14),

              // Active Verification Prompt if backend created PENDING_VERIFICATION
              if (pendingIncident != null) ...[
                Container(
                  decoration: BoxDecoration(
                    color: SahyogColors.warningSoft,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: SahyogColors.warning),
                  ),
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        children: [
                          Icon(Icons.health_and_safety_outlined, color: SahyogColors.warning),
                          SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              'Verification Requested — Are you okay?',
                              style: TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 15.5,
                                color: Color(0xFF78350F),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        'Incident ${pendingIncident.incidentId.substring(0, 8)}… is awaiting confirmation. Tap below to cancel escalation, or leave unanswered to test timeout escalation.',
                        style: const TextStyle(fontSize: 12.5, color: Color(0xFF78350F)),
                      ),
                      const SizedBox(height: 12),
                      SizedBox(
                        width: double.infinity,
                        child: FilledButton.icon(
                          onPressed: controller.isVerifying
                              ? null
                              : () => controller.confirmIAmOk(pendingIncident.incidentId),
                          icon: const Icon(Icons.check_circle_outline),
                          label: Text(
                            controller.isVerifying
                                ? 'Confirming with backend...'
                                : 'I AM OK — Confirm Safety',
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 14),
              ],

              // Error banner
              if (controller.scenarioError != null) ...[
                Card(
                  color: SahyogColors.dangerSoft,
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Text(
                      controller.scenarioError!,
                      style: const TextStyle(
                        color: Color(0xFF7F1D1D),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 14),
              ],

              // Latest Reading & Trend Chart
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Heart-Rate Telemetry',
                                style: TextStyle(
                                  fontSize: 15.5,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              Text(
                                displayBpm != null
                                    ? 'Latest: $displayBpm bpm · ${latestSample != null ? 'Session stream' : 'Backend overview'}'
                                    : 'No readings returned yet',
                                style: const TextStyle(
                                  fontSize: 12.5,
                                  color: SahyogColors.inkMuted,
                                ),
                              ),
                            ],
                          ),
                          if (displayBpm != null)
                            Text(
                              '$displayBpm bpm',
                              style: TextStyle(
                                fontSize: 24,
                                fontWeight: FontWeight.w800,
                                color: displayBpm >= 87
                                    ? SahyogColors.danger
                                    : SahyogColors.teal,
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      HeartRateTrendChart(samples: samples),
                    ],
                  ),
                ),
              ),

              const SizedBox(height: 16),

              // Scenario Controls
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Demo Scenarios (Backend Pipeline)',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                  ),
                  if (controller.activeDemoRunId != null)
                    TextButton.icon(
                      onPressed: controller.resetCurrentScenario,
                      icon: const Icon(Icons.refresh, size: 17),
                      label: const Text('Reset'),
                    ),
                ],
              ),
              const SizedBox(height: 8),

              _ScenarioControlCard(
                title: 'Normal Scenario',
                wireLabel: 'NORMAL',
                description:
                    'Streams stable resting heart rate (~72 bpm). Backend detector produces 0 anomalies and 0 incidents.',
                accent: SahyogColors.teal,
                isRunning: controller.isScenarioRunning &&
                    controller.activeScenario == SimScenario.normal,
                disabled: controller.isScenarioRunning,
                onStart: () => controller.runScenario(SimScenario.normal),
              ),
              const SizedBox(height: 10),
              _ScenarioControlCard(
                title: 'True Anomaly Scenario',
                wireLabel: 'TRUE_ANOMALY',
                description:
                    'Streams sustained elevation (88+ bpm) -> Verification pending -> No-response timeout -> Backend escalation.',
                accent: SahyogColors.danger,
                isRunning: controller.isScenarioRunning &&
                    controller.activeScenario == SimScenario.trueAnomaly,
                disabled: controller.isScenarioRunning,
                onStart: () => controller.runScenario(SimScenario.trueAnomaly),
              ),
              const SizedBox(height: 10),
              _ScenarioControlCard(
                title: 'False Alarm Scenario',
                wireLabel: 'FALSE_ALARM',
                description:
                    'Streams sustained elevation -> Verification pending -> Tap "I AM OK" -> Backend resolves as false alarm.',
                accent: SahyogColors.warning,
                isRunning: controller.isScenarioRunning &&
                    controller.activeScenario == SimScenario.falseAlarm,
                disabled: controller.isScenarioRunning,
                onStart: () => controller.runScenario(SimScenario.falseAlarm),
              ),

              const SizedBox(height: 18),

              // Recent Readings Timeline
              const Text(
                'Recent Readings Timeline',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              if (samples.isEmpty)
                const Card(
                  child: Padding(
                    padding: EdgeInsets.all(16),
                    child: Text(
                      'No simulated samples submitted yet in this session.',
                      style: TextStyle(color: SahyogColors.inkMuted),
                    ),
                  ),
                )
              else
                Card(
                  child: Column(
                    children: samples.reversed.take(8).map((sample) {
                      final isElevated = sample.hr >= 87;
                      return ListTile(
                        dense: true,
                        leading: Icon(
                          Icons.favorite,
                          size: 18,
                          color: isElevated ? SahyogColors.warning : SahyogColors.teal,
                        ),
                        title: Text(
                          '${sample.hr} bpm · SIMULATED',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        subtitle: Text(
                          'Observed ${sample.ts.toIso8601String().substring(11, 19)} UTC',
                          style: const TextStyle(fontSize: 12),
                        ),
                        trailing: StatusPill(
                          label: isElevated ? 'Elevated' : 'Baseline',
                          foreground:
                              isElevated ? SahyogColors.warning : SahyogColors.teal,
                          background: isElevated
                              ? SahyogColors.warningSoft
                              : SahyogColors.tealSoft,
                        ),
                      );
                    }).toList(),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _ScenarioControlCard extends StatelessWidget {
  const _ScenarioControlCard({
    required this.title,
    required this.wireLabel,
    required this.description,
    required this.accent,
    required this.isRunning,
    required this.disabled,
    required this.onStart,
  });

  final String title;
  final String wireLabel;
  final String description;
  final Color accent;
  final bool isRunning;
  final bool disabled;
  final VoidCallback onStart;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text(
                        title,
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          fontSize: 14.5,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: SahyogColors.surfaceAlt,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          wireLabel,
                          style: const TextStyle(
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                            color: SahyogColors.inkMuted,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    description,
                    style: const TextStyle(fontSize: 12.5, color: SahyogColors.inkMuted),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 12),
            FilledButton(
              onPressed: disabled ? null : onStart,
              style: FilledButton.styleFrom(backgroundColor: accent),
              child: Text(isRunning ? 'Running...' : 'Run'),
            ),
          ],
        ),
      ),
    );
  }
}
