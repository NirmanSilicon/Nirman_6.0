import 'package:flutter/material.dart';

import '../../../app/sahyog_controller.dart';
import '../../../app/theme.dart';
import '../../../shared/widgets/sahyog_brand.dart';

class ProfileAboutScreen extends StatefulWidget {
  const ProfileAboutScreen({
    super.key,
    required this.controller,
    required this.onOpenHistory,
    required this.onOpenAuth,
  });

  final SahyogController controller;
  final VoidCallback onOpenHistory;
  final VoidCallback onOpenAuth;

  @override
  State<ProfileAboutScreen> createState() => _ProfileAboutScreenState();
}

class _ProfileAboutScreenState extends State<ProfileAboutScreen> {
  late final TextEditingController _urlController;
  String? _urlError;

  @override
  void initState() {
    super.initState();
    _urlController = TextEditingController(text: widget.controller.baseUrl);
  }

  @override
  void dispose() {
    _urlController.dispose();
    super.dispose();
  }

  Future<void> _applyUrl(String candidate) async {
    setState(() => _urlError = null);
    try {
      _urlController.text = candidate;
      await widget.controller.updateBaseUrl(candidate);
    } catch (error) {
      if (mounted) {
        setState(() => _urlError = error.toString());
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.controller,
      builder: (context, _) {
        return ListView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          children: [
            // Identity Card
            Container(
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [SahyogColors.navy950, SahyogColors.navy800],
                ),
                borderRadius: BorderRadius.circular(18),
              ),
              padding: const EdgeInsets.all(18),
              child: const Row(
                children: [
                  SahyogLogoMark(size: 52),
                  SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'SAHYOG Mobile · v1.0.0+1',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        SizedBox(height: 3),
                        Text(
                          'Detect. Verify. Respond.\nPackage: com.sahyog.sahyog_mobile',
                          style: TextStyle(color: Color(0xFFCBD5E1), fontSize: 12.5),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 14),

            // Backend Connectivity & Physical Device LAN URL Configuration
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Expanded(
                          child: Text(
                            'Backend Connectivity',
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800),
                          ),
                        ),
                        const SizedBox(width: 8),
                        StatusPill(
                          label: widget.controller.linkState == BackendLinkState.connected
                              ? 'Connected'
                              : widget.controller.linkState == BackendLinkState.checking
                                  ? 'Checking'
                                  : 'Offline',
                          foreground: widget.controller.linkState == BackendLinkState.connected
                              ? SahyogColors.teal
                              : SahyogColors.danger,
                          background: widget.controller.linkState == BackendLinkState.connected
                              ? SahyogColors.tealSoft
                              : SahyogColors.dangerSoft,
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    TextField(
                      controller: _urlController,
                      decoration: InputDecoration(
                        labelText: 'Backend API Base URL',
                        hintText: 'http://10.0.2.2:8000/api/v1',
                        errorText: _urlError,
                        border: const OutlineInputBorder(),
                        isDense: true,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        ActionChip(
                          label: const Text('Emulator (10.0.2.2)'),
                          onPressed: () => _applyUrl('http://10.0.2.2:8000/api/v1'),
                        ),
                        ActionChip(
                          label: const Text('ADB / Local (127.0.0.1)'),
                          onPressed: () => _applyUrl('http://127.0.0.1:8000/api/v1'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 10,
                      runSpacing: 8,
                      children: [
                        FilledButton.icon(
                          onPressed: () => _applyUrl(_urlController.text),
                          icon: const Icon(Icons.sync, size: 17),
                          label: const Text('Apply & Test Connection'),
                        ),
                        OutlinedButton.icon(
                          onPressed: widget.controller.startFreshDemoIdentity,
                          icon: const Icon(Icons.restart_alt, size: 17),
                          label: const Text('New Demo Subject'),
                        ),
                      ],
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 10,
                      runSpacing: 8,
                      children: [
                        OutlinedButton.icon(
                          onPressed: widget.onOpenHistory,
                          icon: const Icon(Icons.history, size: 17),
                          label: const Text('Activity History'),
                        ),
                        OutlinedButton.icon(
                          onPressed: widget.onOpenAuth,
                          icon: const Icon(Icons.person_outline, size: 17),
                          label: const Text('Account Sign In / Register'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 14),

            // Workflow Explanation
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Emergency Workflow',
                      style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800),
                    ),
                    SizedBox(height: 8),
                    Text(
                      '1. Detect: Deterministic simulated heart-rate samples are validated and evaluated by the FastAPI Python statistical detector.\n'
                      '2. Verify: Sustained abnormal readings create a PENDING_VERIFICATION incident so the person can tap "I AM OK" to cancel false alarms.\n'
                      '3. Respond: If verification times out without response, the backend worker escalates the incident for caregiver visibility.',
                      style: TextStyle(fontSize: 13, color: SahyogColors.inkMuted),
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: 14),

            // Architecture & Limitations
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Architecture & Prototype Limitations',
                      style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800),
                    ),
                    SizedBox(height: 8),
                    Text(
                      '• Stack: Flutter Android + FastAPI + PostgreSQL + React Caregiver Console.\n'
                      '• Simulated Sensors: No physical smartwatch, BLE, ESP32, or MAX30102 hardware is connected.\n'
                      '• Clinical Disclaimer: SAHYOG is a prototype and is not a clinically validated medical device or emergency-dispatch service.\n'
                      '• Hospitals: Seeded offline directory only; no live bed capacity or ambulance dispatch is implied.',
                      style: TextStyle(fontSize: 13, color: SahyogColors.inkMuted),
                    ),
                  ],
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
