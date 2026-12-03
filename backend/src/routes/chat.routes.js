const express = require('express');
const { ChatMessage } = require('../models/ChatMessage.model');
const { User } = require('../models/User.model');
const { Worker } = require('../models/Worker.model');
const { requireAuth } = require('../middleware/auth.middleware');
const { sendSuccess } = require('../utils/apiResponse');
const { AppError } = require('../utils/AppError');
const { getIo } = require('../socket/socket.server');

const router = express.Router();

const DEFAULT_CHANNELS = [
  { channelId: 'safety-command', name: 'Safety Command Desk (All Zones)', role: 'BROADCAST', status: 'Online', zone: 'All Zones' },
  { channelId: 'zone-a-ops', name: 'Ravi Kumar · Assembly Zone A', role: 'WORKER_LEAD', status: 'Online', zone: 'Assembly Zone A' },
  { channelId: 'zone-b-ops', name: 'Amit Verma · Warehouse Zone B', role: 'FORKLIFT_LEAD', status: 'Online', zone: 'Warehouse Zone B' },
  { channelId: 'zone-c-ops', name: 'Anita Das · Factory Floor Zone C', role: 'INSPECTOR', status: 'Online', zone: 'Zone C' },
  { channelId: 'control-room', name: 'Priya Sahoo · Control Room Zone F', role: 'CONTROL_TECH', status: 'Online', zone: 'Zone F' },
];

const ensureDefaultChatMessages = async () => {
  const count = await ChatMessage.countDocuments();
  if (count > 0) return;
  const now = Date.now();
  await ChatMessage.insertMany([
    {
      channelId: 'safety-command',
      senderName: 'System Administrator (Higher Authority)',
      senderRole: 'ADMINISTRATOR',
      text: 'Morning safety briefing complete. Dual YOLOv11 AI cameras (CAM_001 & CAM_002) and ESP32_001 RFID checkpoints are online across all active zones.',
      createdAt: new Date(now - 7200 * 1000),
    },
    {
      channelId: 'safety-command',
      senderName: 'Zone A Safety Supervisor',
      senderRole: 'SUPERVISOR',
      text: 'Confirmed. Assembly Zone A & Warehouse Zone B RFID attendance is at 90%. Mobile fire siren push channel (wardens-eye) tested and verified.',
      createdAt: new Date(now - 5400 * 1000),
    },
    {
      channelId: 'safety-command',
      senderName: 'Bikash Pattnaik (Supervisor)',
      senderRole: 'SUPERVISOR',
      text: 'Resolved the 120s grace helmet warning in Assembly Zone A — worker donned helmet within 38 seconds of speaker alert.',
      createdAt: new Date(now - 1800 * 1000),
    },
    {
      channelId: 'zone-a-ops',
      senderName: 'Ravi Kumar',
      senderRole: 'WORKER',
      text: 'Assembly Zone A shift handover complete. All 4 operators checked in at ESP32_001 RC522 gate with full PPE.',
      createdAt: new Date(now - 4200 * 1000),
    },
    {
      channelId: 'zone-a-ops',
      senderName: 'Zone A Safety Supervisor',
      senderRole: 'SUPERVISOR',
      text: 'Thanks Ravi. Keep high-visibility vests fastened near conveyor station 2.',
      createdAt: new Date(now - 3900 * 1000),
    },
    {
      channelId: 'zone-b-ops',
      senderName: 'Amit Verma',
      senderRole: 'WORKER',
      text: 'Forklift aisle B2 barricades inspected. Smartphone Wi-Fi AI camera CAM_002 has clear line-of-sight.',
      createdAt: new Date(now - 3100 * 1000),
    },
    {
      channelId: 'zone-c-ops',
      senderName: 'Anita Das',
      senderRole: 'WORKER',
      text: 'Welding bay smoke extractor tested and operational. Safety boots and face shields verified.',
      createdAt: new Date(now - 2400 * 1000),
    },
    {
      channelId: 'control-room',
      senderName: 'Priya Sahoo',
      senderRole: 'WORKER',
      text: 'MongoDB Atlas cloud sync outbox is 100% synced (0 pending retries). SHA-256 incident hash chain verified.',
      createdAt: new Date(now - 900 * 1000),
    },
  ]);
};

router.use(requireAuth);

router.get('/', async (_req, res, next) => {
  try {
    await ensureDefaultChatMessages();
    const [messages, supervisors, workersCount] = await Promise.all([
      ChatMessage.find().sort({ createdAt: 1 }).limit(250),
      User.find({ role: { $in: ['ADMINISTRATOR', 'SUPERVISOR'] }, status: 'ACTIVE' })
        .select('name email role status')
        .lean(),
      Worker.countDocuments({ status: 'ACTIVE' }),
    ]);

    const dynamicContacts = [
      ...DEFAULT_CHANNELS,
      ...supervisors.map((u) => ({
        channelId: `user-${u._id.toString()}`,
        name: `${u.name} (${u.role === 'ADMINISTRATOR' ? 'Higher Authority' : 'Supervisor'})`,
        role: u.role,
        status: 'Online',
        zone: u.email,
      })),
    ];

    return sendSuccess(res, 200, 'Team chat channels and messages retrieved', {
      channels: dynamicContacts,
      messages,
      activeWorkersCount: workersCount,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const channelId = String(req.body?.channelId || 'safety-command').trim();
    const text = String(req.body?.text || '').trim();
    const isUrgent = Boolean(req.body?.isUrgent);
    if (!text) {
      return next(new AppError('Message text cannot be empty.', 400, 'VALIDATION_ERROR'));
    }

    const msg = await ChatMessage.create({
      channelId,
      senderId: req.user.userId,
      senderName: req.user.name,
      senderRole: req.user.role,
      text: text.slice(0, 1000),
      isUrgent,
    });

    const io = getIo();
    if (io) {
      io.emit('chat:message', msg.toJSON());
    }

    return sendSuccess(res, 201, 'Message sent and persisted in MongoDB Atlas', {
      message: msg,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
