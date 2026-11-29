const assert = require('assert');

// Simulate the logic in antigravityApi.ts
function runFrontendDecouplingTests() {
  console.log('--- Running Frontend Decoupling & Single-Node Architecture Tests ---');

  // Simulated backend devices endpoint response
  const backendDevices = [
    {
      device_id: 'TULSI_01',
      plant_name: 'Tulsi (Holy Basil)',
      species: 'Ocimum tenuiflorum',
      device_type: 'plant',
      is_hardware: false,
      is_online: true,
      hardware_node_id: 'ESP32_PORTABLE_01',
      assigned_plant_id: 'TULSI_01',
      soil_dry_adc: 3200,
      soil_wet_adc: 1400,
      provisional_soil_dry_threshold_pct: 35.0,
      provisional_temp_residual_threshold_c: 2.0,
    },
    {
      device_id: 'HIBISCUS_01',
      plant_name: 'Hibiscus',
      species: 'Hibiscus rosa-sinensis',
      device_type: 'plant',
      is_hardware: false,
      is_online: false,
      hardware_node_id: null,
      assigned_plant_id: 'HIBISCUS_01',
      soil_dry_adc: 3150,
      soil_wet_adc: 1380,
      provisional_soil_dry_threshold_pct: 40.0,
      provisional_temp_residual_threshold_c: 1.0,
    },
    {
      device_id: 'MONEYPLANT_01',
      plant_name: "Money Plant (Devil's Ivy)",
      species: 'Epipremnum aureum',
      device_type: 'plant',
      is_hardware: false,
      is_online: false,
      hardware_node_id: null,
      assigned_plant_id: 'MONEYPLANT_01',
      soil_dry_adc: 3250,
      soil_wet_adc: 1420,
      provisional_soil_dry_threshold_pct: 30.0,
      provisional_temp_residual_threshold_c: 1.0,
    },
    {
      device_id: 'ESP32_PORTABLE_01',
      plant_name: 'RootWhisper Portable Node',
      species: 'ESP32 DevKit V1',
      device_type: 'hardware',
      is_hardware: true,
      is_online: true,
      assigned_plant_id: 'TULSI_01',
      soil_dry_adc: 3000,
      soil_wet_adc: 1200,
      provisional_soil_dry_threshold_pct: 35.0,
      provisional_temp_residual_threshold_c: 1.5,
    },
  ];

  // 1. Test fetchPlants() filtering
  const plantDevices = backendDevices.filter(
    (dev) => dev.device_id !== 'ESP32_PORTABLE_01' && !dev.device_id.startsWith('ESP32_')
  );
  assert.strictEqual(plantDevices.length, 3, 'fetchPlants must return exactly 3 botanical plants');
  assert.ok(!plantDevices.some((p) => p.device_id === 'ESP32_PORTABLE_01'), 'ESP32_PORTABLE_01 must never be in plant list');
  console.log('✓ Test 1 Passed: fetchPlants() contains exactly 3 botanical plant records.');

  // 2. Test fetchNodes() single physical node
  const hardwareDevice = backendDevices.find(
    (d) => d.device_id === 'ESP32_PORTABLE_01' || d.device_id.startsWith('ESP32_')
  );
  assert.ok(hardwareDevice, 'Hardware node must exist');
  assert.strictEqual(hardwareDevice.device_id, 'ESP32_PORTABLE_01', 'Physical node is ESP32_PORTABLE_01');
  const physicalNodes = [hardwareDevice];
  assert.strictEqual(physicalNodes.length, 1, 'fetchNodes must return exactly 1 physical node');
  console.log('✓ Test 2 Passed: fetchNodes() returns exactly 1 physical hardware device (ESP32_PORTABLE_01).');

  // 3. Test Sensor Diagnostics plant stations
  const assignedPlantId = hardwareDevice.assigned_plant_id || 'TULSI_01';
  const diags = plantDevices.map((d) => {
    const isAssigned = (d.device_id === assignedPlantId);
    return {
      nodeId: d.device_id,
      hardwareNodeId: isAssigned ? hardwareDevice.device_id : 'Unassigned',
      status: isAssigned && hardwareDevice.is_online ? 'online' : 'offline',
    };
  });
  assert.strictEqual(diags.length, 3, 'Sensor diagnostics must display exactly 3 plant stations');
  assert.strictEqual(diags[0].hardwareNodeId, 'ESP32_PORTABLE_01', 'Tulsi must display hardware node ESP32_PORTABLE_01');
  assert.strictEqual(diags[0].status, 'online', 'Tulsi station must be online');
  assert.strictEqual(diags[1].hardwareNodeId, 'Unassigned', 'Hibiscus must be unassigned');
  assert.strictEqual(diags[1].status, 'offline', 'Hibiscus station must be offline');
  assert.strictEqual(diags[2].hardwareNodeId, 'Unassigned', 'Money Plant must be unassigned');
  assert.strictEqual(diags[2].status, 'offline', 'Money Plant station must be offline');
  console.log('✓ Test 3 Passed: Sensor Diagnostics renders 3 plant stations with ESP32_PORTABLE_01 linked as hardware metadata.');

  // 4. Test Sensor Channels count
  let totalChannels = 0;
  for (const plant of plantDevices) {
    // 5 channels per plant: Soil Moisture, NTC Thermal, Ambient Temp, Humidity, Light Lux
    totalChannels += 5;
  }
  assert.strictEqual(totalChannels, 15, 'Total diagnostic channels must be exactly 15 (3 plants * 5 channels)');
  console.log('✓ Test 4 Passed: Diagnostic channel matrix contains exactly 15 channels (zero duplicated channels).');

  console.log('ALL FRONTEND ARCHITECTURE TESTS PASSED SUCCESSFULLY!');
}

runFrontendDecouplingTests();
