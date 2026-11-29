import React from 'react';
import { useMechGuardStore } from '../../store/useMechGuardStore';
import { 
  Cpu, 
  Wifi, 
  Camera, 
  Server, 
  CheckCircle2, 
  Activity, 
  RefreshCw, 
  Sliders,
  HardDrive
} from 'lucide-react';

export const DeviceFleetView: React.FC = () => {
  const { state } = useMechGuardStore();

  const devices = [
    {
      id: "ESP32-DEV-01",
      name: "Conveyor IoT Gateway Microcontroller",
      type: "ESP32-WROOM-32D",
      status: state.sensor_status,
      ip: "192.168.4.15",
      protocol: "MQTT / QoS 1",
      sampling: "100 Hz (Vibration), 1 Hz (Temp), 10 Hz (Current)",
      firmware: "v2.0.4-prod",
      sensors: ["MPU6050 (I2C: 0x68)", "DS18B20 (OneWire: Pin 4)", "ACS712 (ADC: Pin 34)"]
    },
    {
      id: "CAM-SAFETY-01",
      name: "Industrial Overhead Safety CCTV",
      type: "1080p RTSP Streamer",
      status: "CONNECTED",
      ip: "192.168.4.22",
      protocol: "RTSP / H.264",
      sampling: "14.8 FPS @ 640x480",
      firmware: "YOLOv8n-PPE v1.0",
      sensors: ["Optical Sensor", "Infrared Night Filter"]
    },
    {
      id: "MQTT-MOSQUITTO",
      name: "Local Edge Telemetry Broker",
      type: "Eclipse Mosquitto 2.0",
      status: "CONNECTED",
      ip: "127.0.0.1:1883",
      protocol: "TCP / MQTT",
      sampling: "1 batch/sec (Burst Mode)",
      firmware: "Mosquitto v2.0.18",
      sensors: ["mechguard/+/+/telemetry", "mechguard/+/+/heartbeat", "mechguard/+/+/status"]
    },
    {
      id: "OPCUA-GATEWAY",
      name: "PLC / SCADA Integration Gateway (P1)",
      type: "AsyncUA Server & Client Adapter",
      status: "CONNECTED",
      ip: "opc.tcp://127.0.0.1:4840",
      protocol: "OPC UA Binary",
      sampling: "Subscribed MonitoredItems",
      firmware: "Python asyncua 1.1.0",
      sensors: ["ns=2;s=Motor.VibrationRMS", "ns=2;s=Motor.Temperature", "ns=2;s=Motor.Current"]
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="glass-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#38D6E8]/10 border border-[#38D6E8]/30">
            <Cpu className="w-6 h-6 text-[#38D6E8]" />
          </div>
          <div>
            <h2 className="text-xl font-heading font-bold text-slate-100">
              Hardware & Device Fleet Management
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Live status, sampling telemetry, calibration values, and protocol gateways
            </p>
          </div>
        </div>

        <button 
          onClick={() => window.location.reload()}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#13283D] border border-slate-700 text-xs font-mono text-slate-200 hover:border-[#38D6E8] transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Poll Hardware Gateways
        </button>
      </div>

      {/* Fleet Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {devices.map((dev) => (
          <div key={dev.id} className="glass-card p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[10px] font-mono text-[#38D6E8] font-semibold uppercase block">
                  {dev.id}
                </span>
                <h3 className="font-heading font-bold text-base text-slate-100">
                  {dev.name}
                </h3>
                <span className="text-xs text-slate-400">{dev.type}</span>
              </div>

              <span className={`px-2.5 py-0.5 rounded-full font-mono text-xs font-semibold flex items-center gap-1.5 ${
                dev.status === "CONNECTED"
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                  : "bg-rose-500/20 text-rose-400 border border-rose-500/40"
              }`}>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {dev.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono p-3 rounded-xl bg-[#080F1B] border border-slate-800">
              <div>
                <span className="text-slate-500 block text-[10px]">IP / ENDPOINT</span>
                <span className="text-slate-200">{dev.ip}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">PROTOCOL</span>
                <span className="text-slate-200">{dev.protocol}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">SAMPLING CADENCE</span>
                <span className="text-slate-200">{dev.sampling}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">FIRMWARE / MODEL</span>
                <span className="text-[#8B5CF6]">{dev.firmware}</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-mono text-slate-400 uppercase block mb-1.5 font-semibold">
                Connected Sensors & Node Endpoints:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {dev.sensors.map((s, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded bg-[#13283D] border border-slate-700 text-[10px] font-mono text-slate-300">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
