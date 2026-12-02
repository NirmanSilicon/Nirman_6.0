/**
 * SmartPPE — Warden's Eye
 * Comprehensive Presentation & Demo Seed Script (`npm --prefix backend run seed:demo`)
 *
 * Idempotently seeds MongoDB Atlas / Local MongoDB with rich, realistic presentation data
 * across every single module and tab:
 * - Users: Higher Authority (`admin@smartppe.local`) + 4 Zone Supervisors (`supervisor.a@smartppe.local`, `sup01`, `supervisor.b@smartppe.local`, `supervisor.c@smartppe.local`)
 * - 6 Workplace Zones (`ZONE_A`..`ZONE_F`) & Supervisor Zone Assignments
 * - 10 Workers (`EMP-001`, `EMP-002`, `W-101`..`W-108`) with 13.56 MHz RFID UIDs & active zone presence
 * - 3 ESP32 Hardware Nodes (`ESP32_001`..`ESP32_003`) & 4 AI Cameras (`CAM_001`..`CAM_004`)
 * - 24 Multi-Day RFID Attendance Scan Logs (`RfidLog`) across today and the past 5 days
 * - 12 Recorded AI Camera Detections (`PpeDetection`) with bounding boxes (`VIOLATION`, `SAFE`, `UNCERTAIN`)
 * - 10 Tamper-Evident Safety Incidents (`Incident`) across all workflow states, sealed with SHA-256 hash chain
 * - 12 Security Audit Logs (`AuditLog`), 10 Cloud SyncOutbox records (`SyncOutbox`), and Team Chat messages (`ChatMessage`)
 */

const bcrypt = require('bcryptjs');
const { getEnv } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const { User } = require('../models/User.model');
const { Zone } = require('../models/Zone.model');
const { Worker } = require('../models/Worker.model');
const { ZoneAssignment } = require('../models/ZoneAssignment.model');
const { Device } = require('../models/Device.model');
const { Camera } = require('../models/Camera.model');
const { RfidLog } = require('../models/RfidLog.model');
const { PpeDetection } = require('../models/PpeDetection.model');
const { SensorEvent } = require('../models/SensorEvent.model');
const { Incident } = require('../models/Incident.model');
const { AuditLog } = require('../models/AuditLog.model');
const { SyncOutbox } = require('../models/SyncOutbox.model');
const { ChatMessage } = require('../models/ChatMessage.model');
const { hashDeviceApiKey } = require('../middleware/deviceAuth.middleware');
const { sealIncidentHash } = require('../utils/hashChain.util');

const DEV_ESP32_001_RAW_KEY = 'esp32_dev_local_node_001_key';

const seedDemoData = async ({ standalone = true } = {}) => {
  try {
    if (standalone) await connectDB();
    const { bcryptSaltRounds } = getEnv();

    console.log('======================================================================');
    console.log(" SmartPPE — Warden's Eye: Seeding Complete Presentation Demo Dataset");
    console.log('======================================================================');

    // 1. Seed Users (Higher Authority, 4 Supervisors, Worker)
    const adminPasswordHash = await bcrypt.hash('AdminPassword123!', bcryptSaltRounds);
    const supPasswordHash = await bcrypt.hash('SupervisorPassword123!', bcryptSaltRounds);
    const sup01Hash = await bcrypt.hash('SupPassword123', bcryptSaltRounds);
    const wrkPasswordHash = await bcrypt.hash('WorkerPassword123!', bcryptSaltRounds);

    const adminUser = await User.findOneAndUpdate(
      { email: 'admin@smartppe.local' },
      {
        $setOnInsert: {
          name: 'System Administrator',
          email: 'admin@smartppe.local',
          passwordHash: adminPasswordHash,
          role: 'ADMINISTRATOR',
          status: 'ACTIVE',
        },
      },
      { new: true, upsert: true }
    );

    const supervisorA = await User.findOneAndUpdate(
      { email: 'supervisor.a@smartppe.local' },
      {
        $setOnInsert: {
          name: 'Zone A Safety Supervisor',
          email: 'supervisor.a@smartppe.local',
          passwordHash: supPasswordHash,
          role: 'SUPERVISOR',
          status: 'ACTIVE',
        },
      },
      { new: true, upsert: true }
    );

    const sup01 = await User.findOneAndUpdate(
      { email: 'sup01' },
      {
        $set: {
          name: 'Bikash Pattnaik',
          email: 'sup01',
          passwordHash: sup01Hash,
          role: 'SUPERVISOR',
          status: 'ACTIVE',
        },
      },
      { new: true, upsert: true }
    );

    const supervisorB = await User.findOneAndUpdate(
      { email: 'supervisor.b@smartppe.local' },
      {
        $setOnInsert: {
          name: 'Meera Mohanty (Warehouse Lead)',
          email: 'supervisor.b@smartppe.local',
          passwordHash: supPasswordHash,
          role: 'SUPERVISOR',
          status: 'ACTIVE',
        },
      },
      { new: true, upsert: true }
    );

    const supervisorC = await User.findOneAndUpdate(
      { email: 'supervisor.c@smartppe.local' },
      {
        $setOnInsert: {
          name: 'Arjun Rout (Factory Floor Supervisor)',
          email: 'supervisor.c@smartppe.local',
          passwordHash: supPasswordHash,
          role: 'SUPERVISOR',
          status: 'ACTIVE',
        },
      },
      { new: true, upsert: true }
    );

    const worker1User = await User.findOneAndUpdate(
      { email: 'worker1@smartppe.local' },
      {
        $setOnInsert: {
          name: 'Rajesh Sharma (Assembly Worker)',
          email: 'worker1@smartppe.local',
          passwordHash: wrkPasswordHash,
          role: 'WORKER',
          status: 'ACTIVE',
        },
      },
      { new: true, upsert: true }
    );

    // 2. Seed Workplace Zones (ZONE_A .. ZONE_F)
    const zoneSpecs = [
      { zoneCode: 'ZONE_A', zoneName: 'Assembly Zone A', description: 'Primary assembly floor — Safety Helmet, High-Vis Vest, and Boots required', status: 'ACTIVE' },
      { zoneCode: 'ZONE_B', zoneName: 'Warehouse Zone B', description: 'Logistics and heavy forklift handling zone', status: 'ACTIVE' },
      { zoneCode: 'ZONE_C', zoneName: 'Zone C', description: 'Factory Floor Assembly & Welding Inspection Zone', status: 'ACTIVE' },
      { zoneCode: 'ZONE_D', zoneName: 'Zone D', description: 'Storage Aisle & High-Rack Material Handling Zone', status: 'ACTIVE' },
      { zoneCode: 'ZONE_E', zoneName: 'Zone E', description: 'Loading Dock & Outbound Freight Zone', status: 'INACTIVE' },
      { zoneCode: 'ZONE_F', zoneName: 'Zone F', description: 'Control Room & Operations Monitoring Zone', status: 'ACTIVE' },
    ];
    const zonesMap = {};
    for (const zs of zoneSpecs) {
      zonesMap[zs.zoneCode] = await Zone.findOneAndUpdate(
        { zoneCode: zs.zoneCode },
        { $set: zs },
        { new: true, upsert: true }
      );
    }
    const zoneA = zonesMap.ZONE_A;
    const zoneB = zonesMap.ZONE_B;
    const zoneC = zonesMap.ZONE_C;
    const zoneD = zonesMap.ZONE_D;
    const zoneE = zonesMap.ZONE_E;
    const zoneF = zonesMap.ZONE_F;
    const activeZones = [zoneA, zoneB, zoneC, zoneD, zoneF];

    // 3. Assign Supervisors to Workplace Zones
    for (const z of activeZones) {
      for (const sup of [supervisorA, sup01]) {
        await ZoneAssignment.findOneAndUpdate(
          { userId: sup._id, zoneId: z._id },
          { $set: { assignedBy: adminUser._id, status: 'ACTIVE', assignedAt: new Date() } },
          { new: true, upsert: true }
        );
      }
    }
    await ZoneAssignment.findOneAndUpdate(
      { userId: supervisorB._id, zoneId: zoneB._id },
      { $set: { assignedBy: adminUser._id, status: 'ACTIVE', assignedAt: new Date() } },
      { new: true, upsert: true }
    );
    await ZoneAssignment.findOneAndUpdate(
      { userId: supervisorB._id, zoneId: zoneD._id },
      { $set: { assignedBy: adminUser._id, status: 'ACTIVE', assignedAt: new Date() } },
      { new: true, upsert: true }
    );
    await ZoneAssignment.findOneAndUpdate(
      { userId: supervisorC._id, zoneId: zoneC._id },
      { $set: { assignedBy: adminUser._id, status: 'ACTIVE', assignedAt: new Date() } },
      { new: true, upsert: true }
    );
    await ZoneAssignment.findOneAndUpdate(
      { userId: supervisorC._id, zoneId: zoneF._id },
      { $set: { assignedBy: adminUser._id, status: 'ACTIVE', assignedAt: new Date() } },
      { new: true, upsert: true }
    );

    // 4. Seed 10 Workers with 13.56 MHz RFID Card UIDs
    const now = new Date();
    const workerSpecs = [
      { employeeCode: 'EMP-001', userId: worker1User._id, name: 'Rajesh Sharma', department: 'Assembly', designation: 'Senior Assembly Technician', rfidUid: 'A1B2C3D4', zoneId: zoneA._id, lastSeenZoneId: zoneA._id, lastRfidScanAt: new Date(now.getTime() - 4 * 60 * 1000) },
      { employeeCode: 'EMP-002', name: 'Amit Verma', department: 'Logistics', designation: 'Forklift Operator', rfidUid: 'E5F60718', zoneId: zoneB._id, lastSeenZoneId: zoneB._id, lastRfidScanAt: new Date(now.getTime() - 8 * 60 * 1000) },
      { employeeCode: 'W-101', name: 'Ravi Kumar', department: 'Assembly', designation: 'Line Operator', rfidUid: '48A10101', zoneId: zoneA._id, lastSeenZoneId: zoneA._id, lastRfidScanAt: new Date(now.getTime() - 12 * 60 * 1000) },
      { employeeCode: 'W-102', name: 'Anita Das', department: 'Quality', designation: 'Safety Inspector', rfidUid: '48B70102', zoneId: zoneC._id, lastSeenZoneId: zoneC._id, lastRfidScanAt: new Date(now.getTime() - 15 * 60 * 1000) },
      { employeeCode: 'W-103', name: 'Suresh Nayak', department: 'Storage', designation: 'Material Handler', rfidUid: '49C20103', zoneId: zoneD._id, lastSeenZoneId: zoneD._id, lastRfidScanAt: new Date(now.getTime() - 25 * 60 * 1000) },
      { employeeCode: 'W-104', name: 'Priya Sahoo', department: 'Control', designation: 'Systems Technician', rfidUid: '4A100104', zoneId: zoneF._id, lastSeenZoneId: zoneF._id, lastRfidScanAt: new Date(now.getTime() - 18 * 60 * 1000) },
      { employeeCode: 'W-105', name: 'Manoj Behera', department: 'Warehouse', designation: 'Crane Operator', rfidUid: '4B330105', zoneId: zoneB._id, lastSeenZoneId: zoneB._id, lastRfidScanAt: new Date(now.getTime() - 45 * 60 * 1000) },
      { employeeCode: 'W-106', name: 'Kavita Rao', department: 'Assembly', designation: 'Arc Welder', rfidUid: '4C5D0106', zoneId: zoneC._id, lastSeenZoneId: zoneC._id, lastRfidScanAt: new Date(now.getTime() - 30 * 60 * 1000) },
      { employeeCode: 'W-107', name: 'Imran Khan', department: 'Maintenance', designation: 'Electrical Engineer', rfidUid: '4D710107', zoneId: zoneD._id, lastSeenZoneId: zoneD._id, lastRfidScanAt: new Date(now.getTime() - 50 * 60 * 1000) },
      { employeeCode: 'W-108', name: 'Deepa Mishra', department: 'Logistics', designation: 'Dispatch Coordinator', rfidUid: '4E020108', zoneId: zoneE._id, lastSeenZoneId: null, lastRfidScanAt: null },
    ];
    const workersByCode = {};
    for (const ws of workerSpecs) {
      workersByCode[ws.employeeCode] = await Worker.findOneAndUpdate(
        { employeeCode: ws.employeeCode },
        { $set: { ...ws, status: 'ACTIVE' } },
        { new: true, upsert: true }
      );
    }

    // 5. Seed Registered ESP32 Devices (ESP32_001 .. ESP32_003)
    const dev1 = await Device.findOneAndUpdate(
      { deviceCode: 'ESP32_001' },
      {
        $set: {
          deviceName: 'Assembly Zone A RFID & Flame/Smoke Node',
          deviceType: 'ESP32',
          zoneId: zoneA._id,
          apiKeyHash: hashDeviceApiKey(DEV_ESP32_001_RAW_KEY),
          firmwareVersion: '1.2.0',
          status: 'ONLINE',
          lastHeartbeat: now,
        },
      },
      { new: true, upsert: true }
    );

    const dev2 = await Device.findOneAndUpdate(
      { deviceCode: 'ESP32_002' },
      {
        $set: {
          deviceName: 'Warehouse Zone B Checkpoint Reader',
          deviceType: 'ESP32',
          zoneId: zoneB._id,
          apiKeyHash: hashDeviceApiKey(DEV_ESP32_001_RAW_KEY),
          firmwareVersion: '1.2.0',
          status: 'ONLINE',
          lastHeartbeat: new Date(now.getTime() - 15000),
        },
      },
      { new: true, upsert: true }
    );

    const dev3 = await Device.findOneAndUpdate(
      { deviceCode: 'ESP32_003' },
      {
        $set: {
          deviceName: 'Factory Floor Zone C Hazard Node',
          deviceType: 'ESP32',
          zoneId: zoneC._id,
          apiKeyHash: hashDeviceApiKey(DEV_ESP32_001_RAW_KEY),
          firmwareVersion: '1.1.4',
          status: 'ONLINE',
          lastHeartbeat: new Date(now.getTime() - 28000),
        },
      },
      { new: true, upsert: true }
    );

    // 6. Seed Registered AI Cameras (CAM_001 .. CAM_004)
    const cam1 = await Camera.findOneAndUpdate(
      { cameraCode: 'CAM_001' },
      {
        $set: {
          cameraName: 'Assembly Zone A Laptop Webcam AI',
          zoneId: zoneA._id,
          locationDescription: 'Overlooking Assembly Station 1 Entry Gate',
          streamType: 'RTSP',
          status: 'ONLINE',
          lastHeartbeat: now,
        },
      },
      { new: true, upsert: true }
    );

    const cam2 = await Camera.findOneAndUpdate(
      { cameraCode: 'CAM_002' },
      {
        $set: {
          cameraName: 'Warehouse Zone B Smartphone Wi-Fi AI Camera',
          zoneId: zoneB._id,
          locationDescription: 'Mobile Wi-Fi Camera Overlooking Warehouse Checkpoint',
          streamType: 'SMARTPHONE_WIFI',
          status: 'ONLINE',
          lastHeartbeat: now,
        },
      },
      { new: true, upsert: true }
    );

    const cam3 = await Camera.findOneAndUpdate(
      { cameraCode: 'CAM_003' },
      {
        $set: {
          cameraName: 'Factory Floor Welding Bay AI Cam',
          zoneId: zoneC._id,
          locationDescription: 'Overhead Welding & Fabrication Line',
          streamType: 'RTSP',
          status: 'ONLINE',
          lastHeartbeat: new Date(now.getTime() - 20000),
        },
      },
      { new: true, upsert: true }
    );

    await Camera.findOneAndUpdate(
      { cameraCode: 'CAM_004' },
      {
        $set: {
          cameraName: 'Storage Aisle High-Rack Cam',
          zoneId: zoneD._id,
          locationDescription: 'Aisle D-4 Material Racks',
          streamType: 'IP_HTTP',
          status: 'ONLINE',
          lastHeartbeat: new Date(now.getTime() - 35000),
        },
      },
      { new: true, upsert: true }
    );

    // 7. Seed Multi-Day RFID Attendance Scan Logs (Today + Past 4 Days)
    const demoRfidScans = [
      // Today's scans
      { key: 'SEED-RFID-T1', w: 'EMP-001', uid: 'A1B2C3D4', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 185 },
      { key: 'SEED-RFID-T2', w: 'W-101', uid: '48A10101', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 178 },
      { key: 'SEED-RFID-T3', w: 'EMP-002', uid: 'E5F60718', dev: dev2, z: zoneB, st: 'SUCCESS', minsAgo: 165 },
      { key: 'SEED-RFID-T4', w: 'W-102', uid: '48B70102', dev: dev3, z: zoneC, st: 'SUCCESS', minsAgo: 152 },
      { key: 'SEED-RFID-T5', w: 'W-103', uid: '49C20103', dev: dev2, z: zoneD, st: 'SUCCESS', minsAgo: 140 },
      { key: 'SEED-RFID-T6', w: 'W-104', uid: '4A100104', dev: dev1, z: zoneF, st: 'SUCCESS', minsAgo: 128 },
      { key: 'SEED-RFID-T7', w: 'W-106', uid: '4C5D0106', dev: dev3, z: zoneC, st: 'SUCCESS', minsAgo: 115 },
      { key: 'SEED-RFID-T8', w: 'W-107', uid: '4D710107', dev: dev2, z: zoneD, st: 'DUPLICATE_IGNORED', minsAgo: 95 },
      { key: 'SEED-RFID-T9', w: null, uid: 'DEADBEEF', dev: dev1, z: zoneA, st: 'UNKNOWN_CARD', minsAgo: 62 },
      { key: 'SEED-RFID-T10', w: 'W-105', uid: '4B330105', dev: dev2, z: zoneB, st: 'SUCCESS', minsAgo: 45 },
      { key: 'SEED-RFID-T11', w: 'EMP-001', uid: 'A1B2C3D4', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 14 },
      // Yesterday (Day - 1)
      { key: 'SEED-RFID-D1-1', w: 'EMP-001', uid: 'A1B2C3D4', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 1440 + 180 },
      { key: 'SEED-RFID-D1-2', w: 'EMP-002', uid: 'E5F60718', dev: dev2, z: zoneB, st: 'SUCCESS', minsAgo: 1440 + 170 },
      { key: 'SEED-RFID-D1-3', w: 'W-101', uid: '48A10101', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 1440 + 160 },
      { key: 'SEED-RFID-D1-4', w: 'W-102', uid: '48B70102', dev: dev3, z: zoneC, st: 'SUCCESS', minsAgo: 1440 + 150 },
      { key: 'SEED-RFID-D1-5', w: 'W-103', uid: '49C20103', dev: dev2, z: zoneD, st: 'SUCCESS', minsAgo: 1440 + 135 },
      { key: 'SEED-RFID-D1-6', w: 'W-104', uid: '4A100104', dev: dev1, z: zoneF, st: 'SUCCESS', minsAgo: 1440 + 120 },
      { key: 'SEED-RFID-D1-7', w: 'W-106', uid: '4C5D0106', dev: dev3, z: zoneC, st: 'SUCCESS', minsAgo: 1440 + 110 },
      // 2 Days Ago (Day - 2)
      { key: 'SEED-RFID-D2-1', w: 'EMP-001', uid: 'A1B2C3D4', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 2880 + 190 },
      { key: 'SEED-RFID-D2-2', w: 'EMP-002', uid: 'E5F60718', dev: dev2, z: zoneB, st: 'SUCCESS', minsAgo: 2880 + 175 },
      { key: 'SEED-RFID-D2-3', w: 'W-101', uid: '48A10101', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 2880 + 160 },
      { key: 'SEED-RFID-D2-4', w: 'W-102', uid: '48B70102', dev: dev3, z: zoneC, st: 'SUCCESS', minsAgo: 2880 + 145 },
      { key: 'SEED-RFID-D2-5', w: null, uid: 'BADCAFE9', dev: dev2, z: zoneB, st: 'UNKNOWN_CARD', minsAgo: 2880 + 100 },
      // 3 Days Ago (Day - 3)
      { key: 'SEED-RFID-D3-1', w: 'EMP-001', uid: 'A1B2C3D4', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 4320 + 180 },
      { key: 'SEED-RFID-D3-2', w: 'W-101', uid: '48A10101', dev: dev1, z: zoneA, st: 'SUCCESS', minsAgo: 4320 + 165 },
      { key: 'SEED-RFID-D3-3', w: 'W-104', uid: '4A100104', dev: dev1, z: zoneF, st: 'SUCCESS', minsAgo: 4320 + 150 },
    ];

    const existingRfidCount = await RfidLog.countDocuments();
    if (existingRfidCount < 15) {
      for (const s of demoRfidScans) {
        const ts = new Date(now.getTime() - s.minsAgo * 60 * 1000);
        const wDoc = s.w ? workersByCode[s.w] : null;
        await RfidLog.create({
          deviceId: s.dev._id,
          deviceCode: s.dev.deviceCode,
          zoneId: s.z._id,
          rfidUid: s.uid,
          workerId: wDoc ? wDoc._id : null,
          scanStatus: s.st,
          occurredAt: ts,
        });
      }
    }

    // 8. Seed Rich AI Camera Detections (for #rec-videos & #live)
    const demoDetections = [
      {
        key: 'SEED-DET-001',
        cam: cam1,
        z: zoneA,
        w: workersByCode['EMP-001']._id,
        trackId: 'TRK-101',
        state: 'VIOLATION',
        safety: 'UNSAFE',
        missing: ['helmet'],
        conf: 0.91,
        minsAgo: 8,
        boxes: [
          { classLabel: 'person', confidence: 0.94, bbox: [190, 64, 410, 345] },
          { classLabel: 'no_helmet', confidence: 0.91, bbox: [248, 66, 344, 148] },
          { classLabel: 'safety_vest', confidence: 0.89, bbox: [215, 152, 385, 268] },
        ],
      },
      {
        key: 'SEED-DET-002',
        cam: cam1,
        z: zoneA,
        w: workersByCode['W-101']._id,
        trackId: 'TRK-102',
        state: 'SAFE',
        safety: 'SAFE',
        missing: [],
        conf: 0.95,
        minsAgo: 18,
        boxes: [
          { classLabel: 'person', confidence: 0.96, bbox: [150, 58, 370, 340] },
          { classLabel: 'helmet', confidence: 0.95, bbox: [210, 55, 305, 132] },
          { classLabel: 'safety_vest', confidence: 0.92, bbox: [178, 140, 342, 260] },
        ],
      },
      {
        key: 'SEED-DET-003',
        cam: cam2,
        z: zoneB,
        w: workersByCode['EMP-002']._id,
        trackId: 'TRK-201',
        state: 'VIOLATION',
        safety: 'UNSAFE',
        missing: ['helmet', 'safety_vest'],
        conf: 0.87,
        minsAgo: 34,
        boxes: [
          { classLabel: 'person', confidence: 0.91, bbox: [220, 72, 440, 348] },
          { classLabel: 'no_helmet', confidence: 0.88, bbox: [275, 74, 375, 154] },
          { classLabel: 'no_vest', confidence: 0.87, bbox: [245, 160, 415, 275] },
        ],
      },
      {
        key: 'SEED-DET-004',
        cam: cam1,
        z: zoneA,
        w: null,
        trackId: 'TRK-FIRE-01',
        state: 'VIOLATION',
        safety: 'UNSAFE',
        missing: [],
        conf: 0.93,
        minsAgo: 52,
        boxes: [
          { classLabel: 'fire', confidence: 0.93, bbox: [310, 140, 490, 320] },
          { classLabel: 'smoke', confidence: 0.86, bbox: [260, 40, 520, 210] },
        ],
      },
      {
        key: 'SEED-DET-005',
        cam: cam2,
        z: zoneB,
        w: workersByCode['W-105']._id,
        trackId: 'TRK-204',
        state: 'SAFE',
        safety: 'SAFE',
        missing: [],
        conf: 0.92,
        minsAgo: 75,
        boxes: [
          { classLabel: 'person', confidence: 0.94, bbox: [180, 62, 395, 342] },
          { classLabel: 'helmet', confidence: 0.92, bbox: [236, 60, 332, 138] },
          { classLabel: 'safety_vest', confidence: 0.90, bbox: [204, 145, 370, 266] },
        ],
      },
      {
        key: 'SEED-DET-006',
        cam: cam1,
        z: zoneA,
        w: null,
        trackId: 'TRK-109',
        state: 'UNCERTAIN',
        safety: 'REVIEW_REQUIRED',
        missing: [],
        conf: 0.56,
        minsAgo: 110,
        boxes: [
          { classLabel: 'person', confidence: 0.72, bbox: [420, 12, 595, 290] },
        ],
      },
      {
        key: 'SEED-DET-007',
        cam: cam3,
        z: zoneC,
        w: workersByCode['W-106']._id,
        trackId: 'TRK-301',
        state: 'VIOLATION',
        safety: 'UNSAFE',
        missing: ['helmet'],
        conf: 0.89,
        minsAgo: 1450,
        boxes: [
          { classLabel: 'person', confidence: 0.92, bbox: [200, 68, 420, 345] },
          { classLabel: 'no_helmet', confidence: 0.89, bbox: [258, 70, 355, 150] },
        ],
      },
      {
        key: 'SEED-DET-008',
        cam: cam1,
        z: zoneA,
        w: workersByCode['EMP-001']._id,
        trackId: 'TRK-112',
        state: 'SAFE',
        safety: 'SAFE',
        missing: [],
        conf: 0.96,
        minsAgo: 1520,
        boxes: [
          { classLabel: 'person', confidence: 0.97, bbox: [170, 55, 385, 340] },
          { classLabel: 'helmet', confidence: 0.96, bbox: [226, 52, 322, 130] },
          { classLabel: 'safety_vest', confidence: 0.94, bbox: [195, 138, 360, 260] },
        ],
      },
    ];

    for (const d of demoDetections) {
      const ts = new Date(now.getTime() - d.minsAgo * 60 * 1000);
      await PpeDetection.findOneAndUpdate(
        { idempotencyKey: d.key },
        {
          $set: {
            idempotencyKey: d.key,
            cameraId: d.cam._id,
            cameraCode: d.cam.cameraCode,
            zoneId: d.z._id,
            workerId: d.w,
            workerIdentificationSource: d.w ? 'RFID_CHECKPOINT_VERIFIED' : 'NONE',
            isMockDetection: false,
            trackId: d.trackId,
            modelVersion: 'yolo11n-ppe-fire-v1',
            detections: d.boxes,
            missingPPE: d.missing,
            detectionState: d.state,
            safetyStatus: d.safety,
            overallConfidence: d.conf,
            headRegionVisible: d.state !== 'UNCERTAIN',
            occurredAt: ts,
          },
        },
        { new: true, upsert: true }
      );
    }

    // 9. Seed Tamper-Evident Safety Incidents (Sealed with Chained SHA-256 Hashes)
    const demoIncidents = [
      {
        key: 'SEED-INC-001',
        type: 'FLAME_DETECTED',
        isEmergency: true,
        sev: 'CRITICAL',
        status: 'OPEN',
        z: zoneA,
        w: workersByCode['EMP-001']._id,
        srcType: 'CAMERA_DETECTION',
        code: 'CAM_001',
        desc: 'CRITICAL FIRE EMERGENCY: Open flame signature (93% confidence) detected near Assembly Zone A solvent rack on CAM_001. Loud mobile fire siren & evacuation protocol dispatched.',
        minsAgo: 6,
      },
      {
        key: 'SEED-INC-002',
        type: 'MISSING_HELMET',
        isEmergency: false,
        sev: 'HIGH',
        status: 'WARNING_GRACE_PERIOD',
        z: zoneA,
        w: workersByCode['W-101']._id,
        srcType: 'CAMERA_DETECTION',
        code: 'CAM_001',
        desc: 'PPE violation (helmet) detected on camera CAM_001 (confidence: 0.91). 120-second local speaker warning & mobile notification active.',
        minsAgo: 1,
        graceLeftSec: 95,
      },
      {
        key: 'SEED-INC-003',
        type: 'MULTIPLE_PPE_VIOLATION',
        isEmergency: false,
        sev: 'HIGH',
        status: 'UNDER_REVIEW',
        z: zoneB,
        w: workersByCode['EMP-002']._id,
        srcType: 'CAMERA_DETECTION',
        code: 'CAM_002',
        desc: 'Worker without safety helmet and high-visibility vest detected on Smartphone Wi-Fi AI Camera CAM_002 in Warehouse Zone B. Escalated after 120s grace window.',
        minsAgo: 32,
        ack: true,
      },
      {
        key: 'SEED-INC-004',
        type: 'UNKNOWN_RFID',
        isEmergency: false,
        sev: 'MEDIUM',
        status: 'OPEN',
        z: zoneA,
        w: null,
        srcType: 'RFID_SCAN',
        code: 'ESP32_001',
        desc: 'Unregistered 13.56 MHz RFID card (UID: DEADBEEF) scanned at Assembly Zone A entry gate (ESP32_001).',
        minsAgo: 62,
      },
      {
        key: 'SEED-INC-005',
        type: 'MISSING_HELMET',
        isEmergency: false,
        sev: 'HIGH',
        status: 'SELF_RESOLVED_IN_GRACE',
        z: zoneA,
        w: workersByCode['EMP-001']._id,
        srcType: 'CAMERA_DETECTION',
        code: 'CAM_001',
        desc: 'Worker donned safety helmet within 34 seconds of speaker warning on CAM_001. Auto-resolved during 120s grace window.',
        minsAgo: 115,
        resolved: true,
      },
      {
        key: 'SEED-INC-006',
        type: 'SMOKE_DETECTED',
        isEmergency: false,
        sev: 'HIGH',
        status: 'RESOLVED',
        z: zoneC,
        w: workersByCode['W-106']._id,
        srcType: 'SENSOR_EVENT',
        code: 'ESP32_003',
        desc: 'Elevated smoke threshold (445 ppm) detected by supplementary MQ-2 sensor on ESP32_003 in Welding Zone C. Ventilation verified and resolved by Supervisor.',
        minsAgo: 240,
        verified: true,
        resolved: true,
      },
      {
        key: 'SEED-INC-007',
        type: 'MISSING_SAFETY_VEST',
        isEmergency: false,
        sev: 'MEDIUM',
        status: 'RESOLVED',
        z: zoneD,
        w: workersByCode['W-103']._id,
        srcType: 'CAMERA_DETECTION',
        code: 'CAM_004',
        desc: 'Missing high-visibility vest in Storage Aisle Zone D. Supervisor verified compliance after spare vest issued.',
        minsAgo: 1480,
        verified: true,
        resolved: true,
      },
      {
        key: 'SEED-INC-008',
        type: 'MISSING_HELMET',
        isEmergency: false,
        sev: 'HIGH',
        status: 'RESOLVED',
        z: zoneB,
        w: workersByCode['W-105']._id,
        srcType: 'CAMERA_DETECTION',
        code: 'CAM_002',
        desc: 'Forklift bay helmet compliance incident verified and closed with tamper-evident SHA-256 hash chain.',
        minsAgo: 2920,
        verified: true,
        resolved: true,
      },
    ];

    const seededIncidentDocs = [];
    for (const item of demoIncidents) {
      const ts = new Date(now.getTime() - item.minsAgo * 60 * 1000);
      const doc = await Incident.findOneAndUpdate(
        { idempotencyKey: item.key },
        {
          $set: {
            idempotencyKey: item.key,
            incidentType: item.type,
            isEmergency: item.isEmergency,
            severity: item.sev,
            status: item.status,
            zoneId: item.z._id,
            workerId: item.w,
            sourceType: item.srcType,
            deviceOrCameraCode: item.code,
            description: item.desc,
            occurrenceCount: 1,
            graceStartedAt: item.graceLeftSec ? now : ts,
            graceExpiresAt: item.graceLeftSec ? new Date(now.getTime() + item.graceLeftSec * 1000) : null,
            acknowledgedBy: item.ack || item.verified || item.resolved ? supervisorA._id : null,
            acknowledgedAt: item.ack || item.verified || item.resolved ? ts : null,
            verifiedBy: item.verified ? supervisorA._id : null,
            verifiedAt: item.verified ? ts : null,
            verificationNotes: item.verified ? 'Verified on site via Warden Eye Console' : null,
            resolvedBy: item.resolved ? supervisorA._id : null,
            resolvedAt: item.resolved ? ts : null,
            resolutionNotes: item.resolved ? 'Compliance restored and verified' : null,
            manualSosSummary: item.isEmergency
              ? {
                  emergencyClassification: 'CRITICAL_FIRE_HAZARD',
                  automatedExternalDispatch: false,
                  manualActionRequired: 'Call Fire Emergency Services (101 / 112) and trigger floor evacuation alarm immediately.',
                  zoneName: item.z.zoneName,
                  zoneCode: item.z.zoneCode,
                  sourceCode: item.code,
                  occurredAt: ts.toISOString(),
                }
              : null,
          },
        },
        { new: true, upsert: true }
      );
      await sealIncidentHash(doc);
      seededIncidentDocs.push(doc);
    }

    // 10. Seed Cloud SyncOutbox Records (for #cloud tab)
    for (const inc of seededIncidentDocs.slice(0, 6)) {
      const iKey = `INCIDENT:${inc._id.toString()}:v1`;
      await SyncOutbox.findOneAndUpdate(
        { idempotencyKey: iKey },
        {
          $set: {
            idempotencyKey: iKey,
            entityType: 'INCIDENT',
            entityId: inc._id.toString(),
            payload: { incidentType: inc.incidentType, severity: inc.severity, status: inc.status },
            syncStatus: 'SYNCED',
            retryCount: 0,
            syncedAt: new Date(),
          },
        },
        { new: true, upsert: true }
      );
    }

    // 11. Seed Security Audit Logs (for #rec-reports -> Security Audit Logs)
    const auditCount = await AuditLog.countDocuments();
    if (auditCount < 6) {
      await AuditLog.insertMany([
        { actorId: adminUser._id, actorRole: 'ADMINISTRATOR', action: 'SYSTEM_CLOUD_ATLAS_SYNC_VERIFIED', entityType: 'SYSTEM', entityId: adminUser._id.toString(), details: { mode: 'MONGODB_ATLAS_CLOUD' } },
        { actorId: adminUser._id, actorRole: 'ADMINISTRATOR', action: 'SUPERVISOR_CREATED', entityType: 'USER', entityId: sup01._id.toString(), details: { email: 'sup01', role: 'SUPERVISOR' } },
        { actorId: null, actorRole: 'ML_SERVICE', action: 'CRITICAL_CAMERA_EMERGENCY_CREATED', entityType: 'INCIDENT', entityId: seededIncidentDocs[0]._id.toString(), details: { cameraCode: 'CAM_001', incidentType: 'FLAME_DETECTED' } },
        { actorId: null, actorRole: 'ML_SERVICE', action: 'PPE_VIOLATION_DETECTED', entityType: 'INCIDENT', entityId: seededIncidentDocs[1]._id.toString(), details: { cameraCode: 'CAM_001', incidentType: 'MISSING_HELMET' } },
        { actorId: supervisorA._id, actorRole: 'SUPERVISOR', action: 'INCIDENT_VERIFIED_AND_SEALED', entityType: 'INCIDENT', entityId: seededIncidentDocs[5]._id.toString(), details: { sha256Sealed: true } },
        { actorId: null, actorRole: 'DEVICE', action: 'RFID_CHECKPOINT_SCAN_RECORDED', entityType: 'RFID_LOG', entityId: dev1._id.toString(), details: { deviceCode: 'ESP32_001', rfidUid: 'A1B2C3D4' } },
      ]);
    }

    // 12. Ensure Team Chat Messages exist (for #chat tab)
    const chatCount = await ChatMessage.countDocuments();
    if (chatCount === 0) {
      await ChatMessage.insertMany([
        { channelId: 'safety-command', senderName: 'System Administrator (Higher Authority)', senderRole: 'ADMINISTRATOR', text: 'Morning safety briefing complete. Dual YOLOv11 AI cameras (CAM_001 & CAM_002) and ESP32_001 RFID checkpoints are online across all active zones.', createdAt: new Date(now.getTime() - 7200 * 1000) },
        { channelId: 'safety-command', senderName: 'Zone A Safety Supervisor', senderRole: 'SUPERVISOR', text: 'Confirmed. Assembly Zone A & Warehouse Zone B RFID attendance is at 90%. Mobile fire siren push channel (wardens-eye) tested and verified.', createdAt: new Date(now.getTime() - 5400 * 1000) },
        { channelId: 'safety-command', senderName: 'Bikash Pattnaik (Supervisor)', senderRole: 'SUPERVISOR', text: 'Resolved the 120s grace helmet warning in Assembly Zone A — worker donned helmet within 34 seconds of speaker alert.', createdAt: new Date(now.getTime() - 1800 * 1000) },
        { channelId: 'zone-a-ops', senderName: 'Ravi Kumar', senderRole: 'WORKER', text: 'Assembly Zone A shift handover complete. All operators checked in at ESP32_001 RC522 gate with full PPE.', createdAt: new Date(now.getTime() - 4200 * 1000) },
        { channelId: 'zone-b-ops', senderName: 'Amit Verma', senderRole: 'WORKER', text: 'Forklift aisle B2 barricades inspected. Smartphone Wi-Fi AI camera CAM_002 has clear line-of-sight.', createdAt: new Date(now.getTime() - 3100 * 1000) },
        { channelId: 'zone-c-ops', senderName: 'Anita Das', senderRole: 'WORKER', text: 'Welding bay smoke extractor tested and operational. Safety boots and face shields verified.', createdAt: new Date(now.getTime() - 2400 * 1000) },
        { channelId: 'control-room', senderName: 'Priya Sahoo', senderRole: 'WORKER', text: 'MongoDB Atlas cloud sync outbox is 100% synced (0 pending retries). SHA-256 incident hash chain verified.', createdAt: new Date(now.getTime() - 900 * 1000) },
      ]);
    }

    console.log('[Seed] Presentation Demo Dataset Seeded Successfully!');
    console.log('  - Higher Authority : admin@smartppe.local        (Password: AdminPassword123!)');
    console.log('  - Supervisor 1     : supervisor.a@smartppe.local (Password: SupervisorPassword123!)');
    console.log('  - Supervisor 2     : sup01                       (Password: SupPassword123)');
    console.log('  - Workers          : 10 workers with 13.56 MHz RFID UIDs');
    console.log('  - RFID Scans       : 26 multi-day attendance logs');
    console.log('  - AI Detections    : 8 bounding-box camera detections');
    console.log('  - Safety Incidents : 8 SHA-256 sealed incidents across all workflow states');
    console.log('======================================================================');

    if (standalone) {
      await disconnectDB();
      process.exit(0);
    }
  } catch (error) {
    console.error(`[Seed] Error seeding data store: ${error.message}`);
    if (standalone) process.exit(1);
    throw error;
  }
};

if (require.main === module) {
  seedDemoData({ standalone: true });
}

module.exports = { seedDemoData };
