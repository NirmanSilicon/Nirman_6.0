import 'package:flutter/material.dart';

import '../../../app/sahyog_controller.dart';
import '../../../app/theme.dart';
import '../../../shared/widgets/sahyog_brand.dart';

class ActivityHistoryScreen extends StatelessWidget {
  const ActivityHistoryScreen({super.key, required this.controller});

  final SahyogController controller;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Activity & History')),
      body: ListenableBuilder(
        listenable: controller,
        builder: (context, _) {
          final incidents = controller.incidents;
          final runs = controller.scenarioHistory;
          final events = controller.activityLog;

          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
            children: [
              const Text(
                'Backend Incidents',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              if (incidents.isEmpty)
                const Card(
                  child: Padding(
                    padding: EdgeInsets.all(16),
                    child: Text(
                      'No incidents returned by the backend for this subject yet.',
                      style: TextStyle(color: SahyogColors.inkMuted),
                    ),
                  ),
                )
              else
                ...incidents.map(
                  (incident) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Card(
                      child: ListTile(
                        leading: const Icon(Icons.warning_amber_rounded),
                        title: Text(
                          'Incident ${incident.incidentId.substring(0, 8)}…',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        subtitle: Text(
                          'Created ${incident.createdAt.toUtc().toIso8601String().substring(0, 19)} UTC',
                          style: const TextStyle(fontSize: 12),
                        ),
                        trailing: StatusPill(
                          label: incident.status,
                          foreground: SahyogColors.navy950,
                          background: SahyogColors.surfaceAlt,
                        ),
                      ),
                    ),
                  ),
                ),

              const SizedBox(height: 16),
              const Text(
                'Scenario Execution History',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              if (runs.isEmpty)
                const Card(
                  child: Padding(
                    padding: EdgeInsets.all(16),
                    child: Text(
                      'No scenario runs executed in this session yet.',
                      style: TextStyle(color: SahyogColors.inkMuted),
                    ),
                  ),
                )
              else
                ...runs.map(
                  (run) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Card(
                      child: ListTile(
                        leading: const Icon(Icons.play_circle_outline, color: SahyogColors.teal),
                        title: Text(
                          '${run.scenario} · ${run.demoRunId.substring(0, 8)}…',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        subtitle: Text(
                          'Started ${run.startedAt.toUtc().toIso8601String().substring(11, 19)} UTC',
                          style: const TextStyle(fontSize: 12),
                        ),
                        trailing: StatusPill(
                          label: run.statusLabel,
                          foreground: SahyogColors.navy950,
                          background: SahyogColors.tealSoft,
                        ),
                      ),
                    ),
                  ),
                ),

              const SizedBox(height: 16),
              const Text(
                'Monitoring Events',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 8),
              if (events.isEmpty)
                const Card(
                  child: Padding(
                    padding: EdgeInsets.all(16),
                    child: Text(
                      'No monitoring events recorded yet.',
                      style: TextStyle(color: SahyogColors.inkMuted),
                    ),
                  ),
                )
              else
                ...events.map(
                  (entry) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Card(
                      child: ListTile(
                        dense: true,
                        title: Text(
                          '${entry.category} · ${entry.title}',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        subtitle: Text(
                          '${entry.detail}\n${entry.timestamp.toIso8601String().substring(11, 19)} UTC',
                          style: const TextStyle(fontSize: 12),
                        ),
                        isThreeLine: true,
                      ),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
