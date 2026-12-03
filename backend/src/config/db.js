const jsonStore = require('./jsonStore');
const { getEnv } = require('./env');

let isConnected = false;
let activeDbMode = 'DISCONNECTED';

/**
 * Initialize the standalone Local JSON / In-Memory Data Store (Zero MongoDB connections).
 * - In development/production: loads & persists collections to `backend/data/store.json`.
 * - In test mode (`NODE_ENV=test`): runs purely in memory for fast isolated test execution.
 */
const connectDB = async (customStorePath) => {
  const { nodeEnv, dataStorePath } = getEnv();

  if (jsonStore.connection.readyState === 1) {
    isConnected = true;
    return jsonStore.connection;
  }

  await jsonStore.connect(customStorePath || dataStorePath);
  isConnected = true;
  activeDbMode = nodeEnv === 'test' ? 'IN_MEMORY_STORE' : 'LOCAL_JSON_STORE';

  if (nodeEnv !== 'test') {
    console.log(
      `[DataStore] Standalone JSON store ready (${activeDbMode}): ${dataStorePath || 'backend/data/store.json'} (Zero MongoDB connections)`
    );
  }

  return jsonStore.connection;
};

/**
 * Flush pending changes to disk and close the local JSON store gracefully.
 */
const disconnectDB = async () => {
  if (jsonStore.connection.readyState !== 0) {
    await jsonStore.disconnect();
    isConnected = false;
    activeDbMode = 'DISCONNECTED';
    const { nodeEnv } = getEnv();
    if (nodeEnv !== 'test') {
      console.log('[DataStore] Local JSON store flushed and closed gracefully.');
    }
  }
};

module.exports = {
  connectDB,
  disconnectDB,
  getIsConnected: () => isConnected || jsonStore.connection.readyState === 1,
  getActiveDbMode: () => activeDbMode,
  getDbHost: () => (process.env.NODE_ENV === 'test' ? 'in-memory-store' : 'local-json-store'),
};
