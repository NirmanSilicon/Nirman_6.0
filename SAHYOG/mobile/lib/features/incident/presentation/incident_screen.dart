import 'dart:async';

import 'package:flutter/material.dart';

import '../../../app/sahyog_controller.dart';
import '../../../app/theme.dart';
import '../../../core/api/models/incident_models.dart';
import '../../../shared/widgets/sahyog_brand.dart';

enum _IncidentFilter { all, active, escalated, resolved }

class IncidentScreen extends StatefulWidget {
  const IncidentScreen({super.key, required this.controller});

  final SahyogController controller;

  @override
  State<IncidentScreen> createState() => _IncidentScreenState();
}

class _IncidentScreenState extends State<IncidentScreen> {
  _IncidentFilter _filter = _IncidentFilter.all;
  Timer? _countdownTicker;

  @override
  void initState() {
    super.initState();
    _countdownTicker = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted && widget.controller.activeVerificationIncident != null) {
        setState(() {});
      }
    });
  }

  @override
  void dispose() {
    _countdownTicker?.cancel();
    super.dispose();
  }

  List<IncidentResponse> _filtered(List<IncidentResponse> items) {
    return items.where((item) {
      final status = item.status.toUpperCase();
      switch (_filter) {
        case _IncidentFilter.all:
          return true;
        case _IncidentFilter.active:
          return status == 'PENDING_VERIFICATION' ||
              status == 'ESCALATION_IN_PROGRESS' ||
              status == 'ESCALATED';
        case _IncidentFilter.escalated:
          return status == 'ESCALATED' || status == 'ESCALATION_IN_PROGRESS';
        case _IncidentFilter.resolved:
          return status.startsWith('RESOLVED');
      }
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        final incidents = _filtered(widget.controller.incidents);
        final selected = widget.controller.selectedIncident ??
            (incidents.isNotEmpty ? incidents.first : null);

        return RefreshIndicator(
          onRefresh: widget.controller.refreshAll,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
            children: [
              // Filter Chips
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    for (final entry in const [
                      (_IncidentFilter.all, 'All'),
                      (_IncidentFilter.active, 'Active'),
                      (_IncidentFilter.escalated, 'Escalated'),
                      (_IncidentFilter.resolved, 'Resolved'),
                    ])
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: ChoiceChip(
                          label: Text(entry.$2),
                          selected: _filter == entry.$1,
                          onSelected: (_) => setState(() => _filter = entry.$1),
                        ),
                      ),
                  ],
                ),
              ),

              const SizedBox(height: 14),

              if (incidents.isEmpty)
                const Card(
                  child: Padding(
                    padding: EdgeInsets.all(20),
                    child: Column(
                      children: [
                        Icon(
                          Icons.verified_user_outlined,
                          size: 36,
                          color: SahyogColors.teal,
                        ),
                        SizedBox(height: 10),
                        Text(
                          'No matching incidents',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        SizedBox(height: 4),
                        Text(
                          'Incidents are created exclusively by the backend when sustained abnormal patterns are detected.',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 13,
                            color: SahyogColors.inkMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                )
              else ...[
                // Incident Selector List
                ...incidents.map((item) {
                  final isSelected = selected?.incidentId == item.incidentId;
                  final tone = _statusTone(item.status);
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: Card(
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(16),
                        side: BorderSide(
                          color: isSelected ? tone.$1 : SahyogColors.border,
                          width: isSelected ? 1.8 : 1,
                        ),
                      ),
                      child: ListTile(
                        onTap: () => widget.controller.selectIncident(item),
                        title: Text(
                          'Incident ${item.incidentId.substring(0, 8)}…',
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
                        subtitle: Text(
                          'Created ${_formatUtc(item.createdAt)}',
                          style: const TextStyle(fontSize: 12),
                        ),
                        trailing: StatusPill(
                          label: _humanStatus(item.status),
                          foreground: tone.$1,
                          background: tone.$2,
                        ),
                      ),
                    ),
                  );
                }),

                if (selected != null) ...[
                  const SizedBox(height: 8),
                  _IncidentDetailCard(
                    incident: selected,
                    controller: widget.controller,
                  ),
                ],
              ],
            ],
          ),
        );
      },
    );
  }
}

class _IncidentDetailCard extends StatelessWidget {
  const _IncidentDetailCard({
    required this.incident,
    required this.controller,
  });

  final IncidentResponse incident;
  final SahyogController controller;

  @override
  Widget build(BuildContext context) {
    final normalized = incident.status.toUpperCase();
    final isPending = normalized == 'PENDING_VERIFICATION';
    final isEscalated = normalized == 'ESCALATED' || normalized == 'ESCALATION_IN_PROGRESS';
    final isFalseAlarm = normalized == 'RESOLVED_FALSE_ALARM';

    final deadline = incident.verificationDeadlineAt;
    final secondsRemaining = (isPending && deadline != null)
        ? deadline.difference(DateTime.now().toUtc()).inSeconds.clamp(0, 9999)
        : null;

    final peakSample = controller.sessionSamples.isNotEmpty
        ? controller.sessionSamples
            .map((s) => s.hr)
            .reduce((a, b) => a > b ? a : b)
        : controller.overview?.latestReading?.heartRateBpm;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Incident Lifecycle Detail',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                      ),
                      Text(
                        incident.incidentId,
                        style: const TextStyle(
                          fontSize: 11.5,
                          color: SahyogColors.inkMuted,
                        ),
                      ),
                    ],
                  ),
                ),
                StatusPill(
                  label: _humanStatus(incident.status),
                  foreground: _statusTone(incident.status).$1,
                  background: _statusTone(incident.status).$2,
                ),
              ],
            ),

            const SizedBox(height: 16),

            // Lifecycle Stepper: ANOMALY DETECTED -> PENDING VERIFICATION -> RESOLVED / ESCALATED
            _LifecycleStepRow(
              title: '1. Anomaly Detected',
              subtitle: 'Detected at ${_formatUtc(incident.createdAt)}',
              icon: Icons.monitor_heart_outlined,
              color: SahyogColors.teal,
              active: true,
            ),
            const SizedBox(height: 8),
            _LifecycleStepRow(
              title: '2. Pending Verification',
              subtitle: isPending
                  ? (secondsRemaining != null
                      ? '$secondsRemaining seconds remaining before escalation'
                      : 'Awaiting user response')
                  : isFalseAlarm
                      ? 'User confirmed safety ("I AM OK")'
                      : 'Verification window expired with no response',
              icon: Icons.timer_outlined,
              color: isPending
                  ? SahyogColors.warning
                  : isFalseAlarm
                      ? SahyogColors.teal
                      : SahyogColors.inkMuted,
              active: true,
            ),
            const SizedBox(height: 8),
            _LifecycleStepRow(
              title: isFalseAlarm
                  ? '3. Resolved (False Alarm)'
                  : isEscalated
                      ? '3. Escalated by Backend'
                      : '3. Resolution / Escalation',
              subtitle: incident.resolvedAt != null
                  ? 'Resolved at ${_formatUtc(incident.resolvedAt!)}'
                  : isEscalated
                      ? 'Escalated at ${_formatUtc(incident.updatedAt)} (Mock demo notifier)'
                      : 'Pending outcome from verification window',
              icon: isFalseAlarm
                  ? Icons.check_circle_outline
                  : isEscalated
                      ? Icons.notification_important_outlined
                      : Icons.hourglass_empty_rounded,
              color: isFalseAlarm
                  ? SahyogColors.teal
                  : isEscalated
                      ? SahyogColors.danger
                      : SahyogColors.inkMuted,
              active: !isPending,
            ),

            const SizedBox(height: 16),

            // Metadata Summary
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: SahyogColors.surfaceAlt,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _FactLine(
                    label: 'Event Type',
                    value: peakSample != null
                        ? 'Sustained Heart-Rate Anomaly ($peakSample bpm peak · SIMULATED)'
                        : 'Backend Anomaly Event',
                  ),
                  _FactLine(label: 'Backend Status', value: incident.status),
                  _FactLine(label: 'Detection Time', value: _formatUtc(incident.createdAt)),
                  if (incident.demoRunId != null)
                    _FactLine(
                      label: 'Demo Run ID',
                      value: '${incident.demoRunId!.substring(0, 8)}…',
                    ),
                  if (incident.resolvedAt != null)
                    _FactLine(
                      label: 'Resolved At',
                      value: _formatUtc(incident.resolvedAt!),
                    ),
                ],
              ),
            ),

            if (isPending) ...[
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: controller.isVerifying
                      ? null
                      : () => controller.confirmIAmOk(incident.incidentId),
                  icon: const Icon(Icons.check_circle_outline),
                  label: Text(
                    controller.isVerifying
                        ? 'Sending I AM OK...'
                        : 'I AM OK — Cancel Pending Escalation',
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _LifecycleStepRow extends StatelessWidget {
  const _LifecycleStepRow({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.color,
    required this.active,
  });

  final String title;
  final String subtitle;
  final IconData icon;
  final Color color;
  final bool active;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: active ? color.withValues(alpha: 0.08) : SahyogColors.surfaceAlt,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: active ? color.withValues(alpha: 0.35) : SahyogColors.border,
        ),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 13.5,
                    color: active ? SahyogColors.ink : SahyogColors.inkMuted,
                  ),
                ),
                Text(
                  subtitle,
                  style: const TextStyle(fontSize: 12, color: SahyogColors.inkMuted),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _FactLine extends StatelessWidget {
  const _FactLine({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 112,
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 12,
                color: SahyogColors.inkMuted,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}

(Color, Color) _statusTone(String status) {
  switch (status.toUpperCase()) {
    case 'ESCALATED':
    case 'ESCALATION_IN_PROGRESS':
      return (SahyogColors.danger, SahyogColors.dangerSoft);
    case 'PENDING_VERIFICATION':
      return (SahyogColors.warning, SahyogColors.warningSoft);
    case 'RESOLVED_FALSE_ALARM':
    case 'RESOLVED':
      return (SahyogColors.teal, SahyogColors.tealSoft);
    default:
      return (SahyogColors.inkMuted, SahyogColors.surfaceAlt);
  }
}

String _humanStatus(String status) {
  switch (status.toUpperCase()) {
    case 'PENDING_VERIFICATION':
      return 'Pending Verification';
    case 'ESCALATION_IN_PROGRESS':
      return 'Escalating';
    case 'ESCALATED':
      return 'Escalated';
    case 'RESOLVED_FALSE_ALARM':
      return 'Resolved (False Alarm)';
    case 'RESOLVED':
      return 'Resolved';
    default:
      return status;
  }
}

String _formatUtc(DateTime dt) {
  final utc = dt.toUtc().toIso8601String();
  return '${utc.substring(0, 10)} ${utc.substring(11, 19)} UTC';
}
