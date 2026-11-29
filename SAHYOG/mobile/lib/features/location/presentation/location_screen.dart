import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../../app/sahyog_controller.dart';
import '../../../app/theme.dart';
import '../../../core/api/models/hospital_models.dart';
import '../../../core/location/location_models.dart';
import '../../../shared/widgets/sahyog_brand.dart';

class LocationHospitalsScreen extends StatelessWidget {
  const LocationHospitalsScreen({super.key, required this.controller});

  final SahyogController controller;

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: controller,
      builder: (context, _) {
        final access = controller.locationAccessState;
        final location = controller.deviceLocation;
        final hospitalsResponse = controller.nearbyHospitals;

        return ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            // Runtime Location Permission & Snapshot Card
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.my_location, color: SahyogColors.teal),
                        const SizedBox(width: 8),
                        const Expanded(
                          child: Text(
                            'Subject Location',
                            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                          ),
                        ),
                        StatusPill(
                          label: location != null ? location.sourceKind : 'PERMISSION NEEDED',
                          foreground: SahyogColors.navy950,
                          background: SahyogColors.cyanSoft,
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    if (access == LocationAccessState.unrequested) ...[
                      const Text(
                        'Foreground location is requested only when you tap below so SAHYOG can display coordinates and query the seeded nearby hospital directory. Background location is never requested.',
                        style: TextStyle(fontSize: 13, color: SahyogColors.inkMuted),
                      ),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        children: [
                          FilledButton.icon(
                            onPressed: controller.isLoadingLocation
                                ? null
                                : controller.requestLocationAndFetchHospitals,
                            icon: const Icon(Icons.location_searching),
                            label: Text(
                              controller.isLoadingLocation
                                  ? 'Resolving...'
                                  : 'Allow & Fetch Location',
                            ),
                          ),
                          OutlinedButton(
                            onPressed: controller.denyLocationPermission,
                            child: const Text('Deny'),
                          ),
                        ],
                      ),
                    ] else if (access == LocationAccessState.denied) ...[
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: SahyogColors.warningSoft,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Text(
                          'Location permission denied. Coordinates and hospital lookup remain hidden until permission is granted.',
                          style: TextStyle(fontSize: 12.5, color: Color(0xFF78350F)),
                        ),
                      ),
                      const SizedBox(height: 12),
                      FilledButton.icon(
                        onPressed: controller.isLoadingLocation
                            ? null
                            : controller.requestLocationAndFetchHospitals,
                        icon: const Icon(Icons.refresh),
                        label: const Text('Grant Location Access'),
                      ),
                    ] else if (controller.isLoadingLocation && location == null) ...[
                      const ShimmerSkeletonCard(height: 84),
                    ] else if (location != null) ...[
                      Text(
                        '${location.latitude.toStringAsFixed(5)}, ${location.longitude.toStringAsFixed(5)}',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Captured ${location.capturedAt.toUtc().toIso8601String().substring(11, 19)} UTC · Accuracy ${location.accuracyMeters?.toStringAsFixed(1) ?? 'N/A'} m',
                        style: const TextStyle(fontSize: 12.5, color: SahyogColors.inkMuted),
                      ),
                      if (controller.backendLocation != null) ...[
                        const SizedBox(height: 6),
                        Text(
                          'Synced with backend snapshot ${controller.backendLocation!.locationSnapshotId.substring(0, 8)}…',
                          style: const TextStyle(
                            fontSize: 12,
                            color: SahyogColors.teal,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                      const SizedBox(height: 12),
                      OutlinedButton.icon(
                        onPressed: controller.isLoadingLocation
                            ? null
                            : controller.requestLocationAndFetchHospitals,
                        icon: const Icon(Icons.refresh, size: 17),
                        label: const Text('Refresh Location & Hospitals'),
                      ),
                    ],
                  ],
                ),
              ),
            ),

            if (controller.locationError != null) ...[
              const SizedBox(height: 12),
              Card(
                color: SahyogColors.dangerSoft,
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Text(
                    controller.locationError!,
                    style: const TextStyle(
                      color: Color(0xFF7F1D1D),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
            ],

            if (location != null) ...[
              const SizedBox(height: 14),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Expanded(
                            child: Text(
                              'Proximity Plot (Demo)',
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                            ),
                          ),
                          SizedBox(width: 8),
                          StatusPill(
                            label: 'Relative Coordinates',
                            foreground: SahyogColors.navy950,
                            background: SahyogColors.surfaceAlt,
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      SizedBox(
                        height: 200,
                        width: double.infinity,
                        child: CustomPaint(
                          painter: _ProximityRadarPainter(
                            location: location,
                            hospitals: hospitalsResponse?.hospitals ?? const [],
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],

            const SizedBox(height: 16),

            // Seeded Nearby Hospitals
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Expanded(
                  child: Text(
                    'Nearby Hospitals',
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                  ),
                ),
                if (hospitalsResponse != null) ...[
                  const SizedBox(width: 8),
                  Flexible(
                    child: StatusPill(
                      label: hospitalsResponse.provider ?? 'SEEDED_DEMO_DIRECTORY',
                      foreground: SahyogColors.navy950,
                      background: SahyogColors.cyanSoft,
                    ),
                  ),
                ],
              ],
            ),
            const SizedBox(height: 8),

            if (hospitalsResponse == null)
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(16),
                  child: Text(
                    'Grant location access above to query seeded nearby hospitals from the backend.',
                    style: TextStyle(color: SahyogColors.inkMuted),
                  ),
                ),
              )
            else ...[
              ...hospitalsResponse.hospitals.map(
                (hospital) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    child: ListTile(
                      leading: CircleAvatar(
                        backgroundColor: SahyogColors.tealSoft,
                        foregroundColor: SahyogColors.teal,
                        child: const Icon(Icons.local_hospital),
                      ),
                      title: Text(
                        hospital.name,
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      subtitle: Text(
                        '${hospital.address}\n${hospital.sourceKind} · ${hospital.latitude.toStringAsFixed(4)}, ${hospital.longitude.toStringAsFixed(4)}',
                        style: const TextStyle(fontSize: 12),
                      ),
                      isThreeLine: true,
                      trailing: Text(
                        hospital.distanceMeters < 1000
                            ? '${hospital.distanceMeters.round()} m'
                            : '${(hospital.distanceMeters / 1000).toStringAsFixed(1)} km',
                        style: const TextStyle(
                          fontWeight: FontWeight.w800,
                          color: SahyogColors.teal,
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 6),
              Text(
                hospitalsResponse.disclaimer,
                style: const TextStyle(fontSize: 12, color: SahyogColors.inkMuted),
              ),
            ],
          ],
        );
      },
    );
  }
}

class _ProximityRadarPainter extends CustomPainter {
  _ProximityRadarPainter({required this.location, required this.hospitals});

  final LocationReading location;
  final List<NearbyHospital> hospitals;

  @override
  void paint(Canvas canvas, Size size) {
    final bg = Paint()..color = SahyogColors.navy950;
    canvas.drawRRect(
      RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(14)),
      bg,
    );

    final center = Offset(size.width / 2, size.height / 2);
    final ringPaint = Paint()
      ..color = SahyogColors.tealBright.withValues(alpha: 0.22)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;

    for (final radius in [32.0, 62.0, 90.0]) {
      canvas.drawCircle(center, radius, ringPaint);
    }

    var maxSpan = 0.045;
    for (final h in hospitals) {
      maxSpan = math.max(maxSpan, (h.latitude - location.latitude).abs() * 1.4);
      maxSpan = math.max(maxSpan, (h.longitude - location.longitude).abs() * 1.4);
    }

    final textPainter = TextPainter(textDirection: TextDirection.ltr);
    for (final h in hospitals) {
      final dx = ((h.longitude - location.longitude) / maxSpan) * 76;
      final dy = -((h.latitude - location.latitude) / maxSpan) * 76;
      final pt = center + Offset(dx, dy);
      canvas.drawLine(
        center,
        pt,
        Paint()
          ..color = SahyogColors.cyan.withValues(alpha: 0.35)
          ..strokeWidth = 1.2,
      );
      canvas.drawCircle(pt, 5, Paint()..color = SahyogColors.cyan);

      final shortName = h.name.replaceFirst('Sahyog Demo ', '');
      textPainter.text = TextSpan(
        text: shortName,
        style: const TextStyle(color: Color(0xFFE2E8F0), fontSize: 10),
      );
      textPainter.layout();
      textPainter.paint(
        canvas,
        Offset(
          (pt.dx + 7).clamp(8.0, math.max(8.0, size.width - textPainter.width - 8)),
          (pt.dy - 6).clamp(8.0, math.max(8.0, size.height - 16)),
        ),
      );
    }

    canvas.drawCircle(
      center,
      12,
      Paint()..color = SahyogColors.tealBright.withValues(alpha: 0.25),
    );
    canvas.drawCircle(center, 5.5, Paint()..color = SahyogColors.tealBright);
  }

  @override
  bool shouldRepaint(covariant _ProximityRadarPainter oldDelegate) {
    return oldDelegate.location != location || oldDelegate.hospitals != hospitals;
  }
}
