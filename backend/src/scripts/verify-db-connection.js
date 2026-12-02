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
const { IncidentEvidence } = require('../models/IncidentEvidence.model');
const { AuditLog } = require('../models/AuditLog.model');

const verifyConnection = async () => {
  try {
    const conn = await connectDB();
    const collections = Object.keys(conn.collections);
    console.log('[Verification] Standalone Local JSON Data Store Active (Zero MongoDB)');
    console.log(`[Verification] Store Name: ${conn.name} (${conn.host})`);
    console.log(`[Verification] Initialized Collections (${collections.length}):`, collections.sort().join(', '));
    console.log('[Verification] Counts:', {
      users: await User.countDocuments(),
      zones: await Zone.countDocuments(),
      workers: await Worker.countDocuments(),
      zoneAssignments: await ZoneAssignment.countDocuments(),
      devices: await Device.countDocuments(),
      cameras: await Camera.countDocuments(),
      rfidLogs: await RfidLog.countDocuments(),
      ppeDetections: await PpeDetection.countDocuments(),
      sensorEvents: await SensorEvent.countDocuments(),
      incidents: await Incident.countDocuments(),
      incidentEvidences: await IncidentEvidence.countDocuments(),
      auditLogs: await AuditLog.countDocuments(),
    });
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error(`[Verification] Store verification failed: ${error.message}`);
    process.exit(1);
  }
};

verifyConnection();
