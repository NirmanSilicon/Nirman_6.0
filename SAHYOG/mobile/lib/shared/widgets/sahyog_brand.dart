import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../app/theme.dart';
import '../../features/monitoring/domain/hr_sample.dart';

/// Original vector SAHYOG shield + ECG waveform emblem.
class SahyogLogoMark extends StatelessWidget {
  const SahyogLogoMark({super.key, this.size = 56});

  final double size;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(painter: _SahyogLogoPainter()),
    );
  }
}

class _SahyogLogoPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width;
    final h = size.height;

    final shieldPath = Path()
      ..moveTo(w * 0.5, h * 0.08)
      ..lineTo(w * 0.86, h * 0.23)
      ..lineTo(w * 0.86, h * 0.52)
      ..cubicTo(w * 0.86, h * 0.74, w * 0.69, h * 0.89, w * 0.5, h * 0.94)
      ..cubicTo(w * 0.31, h * 0.89, w * 0.14, h * 0.74, w * 0.14, h * 0.52)
      ..lineTo(w * 0.14, h * 0.23)
      ..close();

    final fillPaint = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [Color(0xFF0D9488), Color(0xFF0284C7)],
      ).createShader(Rect.fromLTWH(0, 0, w, h))
      ..style = PaintingStyle.fill;

    canvas.drawPath(shieldPath, fillPaint);

    final borderPaint = Paint()
      ..color = SahyogColors.tealBright.withValues(alpha: 0.85)
      ..style = PaintingStyle.stroke
      ..strokeWidth = math.max(1.5, w * 0.035);
    canvas.drawPath(shieldPath, borderPaint);

    final pulsePath = Path()
      ..moveTo(w * 0.22, h * 0.53)
      ..lineTo(w * 0.34, h * 0.53)
      ..lineTo(w * 0.41, h * 0.34)
      ..lineTo(w * 0.50, h * 0.69)
      ..lineTo(w * 0.58, h * 0.45)
      ..lineTo(w * 0.64, h * 0.53)
      ..lineTo(w * 0.78, h * 0.53);

    final pulsePaint = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..strokeWidth = math.max(2.0, w * 0.055);
    canvas.drawPath(pulsePath, pulsePaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class LivePulseDot extends StatefulWidget {
  const LivePulseDot({
    super.key,
    this.color = SahyogColors.tealBright,
    this.size = 10,
    this.animate = true,
  });

  final Color color;
  final double size;
  final bool animate;

  @override
  State<LivePulseDot> createState() => _LivePulseDotState();
}

class _LivePulseDotState extends State<LivePulseDot>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1600),
    );
    if (widget.animate) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void didUpdateWidget(covariant LivePulseDot oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.animate && !_controller.isAnimating) {
      _controller.repeat(reverse: true);
    } else if (!widget.animate && _controller.isAnimating) {
      _controller.stop();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final disableAnimations = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    if (disableAnimations || !widget.animate) {
      return Container(
        width: widget.size,
        height: widget.size,
        decoration: BoxDecoration(color: widget.color, shape: BoxShape.circle),
      );
    }

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final scale = 1.0 + (_controller.value * 0.35);
        return Stack(
          alignment: Alignment.center,
          children: [
            Transform.scale(
              scale: scale,
              child: Container(
                width: widget.size * 1.6,
                height: widget.size * 1.6,
                decoration: BoxDecoration(
                  color: widget.color.withValues(alpha: 0.25 * (1 - _controller.value)),
                  shape: BoxShape.circle,
                ),
              ),
            ),
            Container(
              width: widget.size,
              height: widget.size,
              decoration: BoxDecoration(color: widget.color, shape: BoxShape.circle),
            ),
          ],
        );
      },
    );
  }
}

class StatusPill extends StatelessWidget {
  const StatusPill({
    super.key,
    required this.label,
    required this.foreground,
    required this.background,
    this.icon,
  });

  final String label;
  final Color foreground;
  final Color background;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 14, color: foreground),
            const SizedBox(width: 5),
          ],
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: foreground,
                fontSize: 11.5,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Real-time heart-rate trend chart painted strictly from backend/simulator samples.
class HeartRateTrendChart extends StatelessWidget {
  const HeartRateTrendChart({
    super.key,
    required this.samples,
    this.height = 185,
  });

  final List<HrSample> samples;
  final double height;

  @override
  Widget build(BuildContext context) {
    if (samples.isEmpty) {
      return Container(
        height: height,
        width: double.infinity,
        decoration: BoxDecoration(
          color: SahyogColors.surfaceAlt,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: SahyogColors.border),
        ),
        padding: const EdgeInsets.all(20),
        child: const Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.monitor_heart_outlined, size: 30, color: SahyogColors.inkMuted),
            SizedBox(height: 8),
            Text(
              'No readings recorded yet',
              style: TextStyle(fontWeight: FontWeight.w700, color: SahyogColors.ink),
            ),
            SizedBox(height: 4),
            Text(
              'Start Normal, True Anomaly, or False Alarm below to stream simulated readings to the backend.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12.5, color: SahyogColors.inkMuted),
            ),
          ],
        ),
      );
    }

    return SizedBox(
      height: height,
      width: double.infinity,
      child: CustomPaint(
        painter: _HeartRateChartPainter(samples: samples),
      ),
    );
  }
}

class _HeartRateChartPainter extends CustomPainter {
  _HeartRateChartPainter({required this.samples});

  final List<HrSample> samples;

  @override
  void paint(Canvas canvas, Size size) {
    const padLeft = 38.0;
    const padRight = 14.0;
    const padTop = 14.0;
    const padBottom = 24.0;

    final chartRect = Rect.fromLTWH(
      padLeft,
      padTop,
      math.max(10, size.width - padLeft - padRight),
      math.max(10, size.height - padTop - padBottom),
    );

    final bgPaint = Paint()
      ..color = SahyogColors.navy950
      ..style = PaintingStyle.fill;
    canvas.drawRRect(
      RRect.fromRectAndRadius(Offset.zero & size, const Radius.circular(14)),
      bgPaint,
    );

    final rates = samples.map((s) => s.hr).toList();
    final minRate = math.min(55, rates.reduce(math.min) - 6);
    final maxRate = math.max(115, rates.reduce(math.max) + 8);
    final range = math.max(10, maxRate - minRate);

    double yForBpm(num bpm) {
      final ratio = (bpm - minRate) / range;
      return chartRect.bottom - ratio * chartRect.height;
    }

    // Threshold zone hint (prototype anomaly reference > 87 bpm)
    final thresholdY = yForBpm(87).clamp(chartRect.top, chartRect.bottom);
    final zonePaint = Paint()
      ..color = SahyogColors.danger.withValues(alpha: 0.08)
      ..style = PaintingStyle.fill;
    canvas.drawRect(
      Rect.fromLTRB(chartRect.left, chartRect.top, chartRect.right, thresholdY),
      zonePaint,
    );

    final gridPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.1)
      ..strokeWidth = 1;

    final textPainter = TextPainter(textDirection: TextDirection.ltr);
    for (final tick in [minRate, ((minRate + maxRate) ~/ 2), maxRate]) {
      final y = yForBpm(tick);
      canvas.drawLine(Offset(chartRect.left, y), Offset(chartRect.right, y), gridPaint);
      textPainter.text = TextSpan(
        text: '$tick',
        style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 10.5),
      );
      textPainter.layout();
      textPainter.paint(
        canvas,
        Offset(chartRect.left - textPainter.width - 6, y - textPainter.height / 2),
      );
    }

    final points = <Offset>[];
    for (var i = 0; i < samples.length; i++) {
      final xRatio = samples.length == 1 ? 0.5 : i / (samples.length - 1);
      final x = chartRect.left + xRatio * chartRect.width;
      final y = yForBpm(samples[i].hr);
      points.add(Offset(x, y));
    }

    if (points.length >= 2) {
      final linePath = Path()..moveTo(points.first.dx, points.first.dy);
      final areaPath = Path()
        ..moveTo(points.first.dx, chartRect.bottom)
        ..lineTo(points.first.dx, points.first.dy);

      for (var i = 1; i < points.length; i++) {
        linePath.lineTo(points[i].dx, points[i].dy);
        areaPath.lineTo(points[i].dx, points[i].dy);
      }
      areaPath
        ..lineTo(points.last.dx, chartRect.bottom)
        ..close();

      final areaPaint = Paint()
        ..shader = LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [
            SahyogColors.tealBright.withValues(alpha: 0.34),
            SahyogColors.tealBright.withValues(alpha: 0.02),
          ],
        ).createShader(chartRect);
      canvas.drawPath(areaPath, areaPaint);

      final linePaint = Paint()
        ..color = SahyogColors.tealBright
        ..strokeWidth = 2.6
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..style = PaintingStyle.stroke;
      canvas.drawPath(linePath, linePaint);
    }

    for (var i = 0; i < points.length; i++) {
      final isAbnormal = samples[i].hr >= 87;
      final dotColor = isAbnormal ? SahyogColors.warning : SahyogColors.tealBright;
      final isLast = i == points.length - 1;
      canvas.drawCircle(
        points[i],
        isLast ? 5.0 : 3.2,
        Paint()..color = dotColor,
      );
      if (isLast) {
        canvas.drawCircle(
          points[i],
          8.5,
          Paint()..color = dotColor.withValues(alpha: 0.25),
        );
      }
    }

    textPainter.text = const TextSpan(
      text: 'SIMULATED BPM TREND',
      style: TextStyle(
        color: Color(0xFF94A3B8),
        fontSize: 10,
        fontWeight: FontWeight.w700,
        letterSpacing: 0.6,
      ),
    );
    textPainter.layout();
    textPainter.paint(canvas, Offset(chartRect.left, size.height - 17));
  }

  @override
  bool shouldRepaint(covariant _HeartRateChartPainter oldDelegate) {
    return oldDelegate.samples != samples;
  }
}

class ShimmerSkeletonCard extends StatelessWidget {
  const ShimmerSkeletonCard({super.key, this.height = 96});

  final double height;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      decoration: BoxDecoration(
        color: SahyogColors.surfaceAlt,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: SahyogColors.border),
      ),
    );
  }
}
