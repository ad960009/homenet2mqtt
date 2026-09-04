import { describe, it, expect, vi } from 'vitest';
import { ProtocolManager } from '../../src/protocol/protocol-manager';
import { LightDevice } from '../../src/protocol/devices/light.device';
import { ClimateDevice } from '../../src/protocol/devices/climate.device';
import { LightEntity } from '../../src/domain/entities/light.entity';
import { ProtocolConfig } from '../../src/protocol/types';
import { Buffer } from 'buffer';

describe('ProtocolManager known command matching', () => {
  const protocolConfig: ProtocolConfig = {
    packet_defaults: {
      rx_length: 8,
      tx_checksum: 'add',
    },
  };

  const lightConfig: LightEntity = {
    id: 'light_1',
    name: 'Living Room Light',
    type: 'light',
    state: { data: [0xb0, 0x00, 0x01] },
    state_on: { data: [0x01], index: 1 },
    state_off: { data: [0x00], index: 1 },
    command_on: { data: [0x31, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00] },
    command_off: { data: [0x31, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00] },
    command_update: { data: [0x30, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00] },
  };

  it('should match known command_update packet and emit command-packet instead of unmatched-packet', () => {
    const pm = new ProtocolManager(protocolConfig);
    const device = new LightDevice(lightConfig, protocolConfig);
    pm.registerDevice(device);

    const onCommandPacket = vi.fn();
    const onUnmatchedPacket = vi.fn();
    pm.on('command-packet', onCommandPacket);
    pm.on('unmatched-packet', onUnmatchedPacket);

    // Frame for command_update: 0x30 + 0x01 + 0x00 + 0x00 + 0x00 + 0x00 + 0x00 = sum 0x31
    const queryPacket = Buffer.from([0x30, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x31]);
    pm.handleIncomingChunk(queryPacket);

    expect(onCommandPacket).toHaveBeenCalledTimes(1);
    expect(onCommandPacket).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceId: 'light_1',
        command: 'command_update',
        packet: queryPacket,
      }),
    );
    expect(onUnmatchedPacket).not.toHaveBeenCalled();
  });

  it('should match known climate command_update packet with ack schema', () => {
    const pm = new ProtocolManager(protocolConfig);
    const climateDevice = new ClimateDevice(
      {
        id: 'heater_1',
        name: '거실 난방',
        type: 'climate',
        state: { data: [0x82, 0x00, 0x01], mask: [0xff, 0x00, 0xff] },
        command_update: {
          data: [0x02, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00],
          ack: {
            data: [0x82, 0x00, 0x01],
            mask: [0xff, 0x00, 0xff],
          },
        },
      } as any,
      protocolConfig,
    );
    pm.registerDevice(climateDevice);

    const onCommandPacket = vi.fn();
    const onUnmatchedPacket = vi.fn();
    pm.on('command-packet', onCommandPacket);
    pm.on('unmatched-packet', onUnmatchedPacket);

    // Frame for boiler query: 0x02 + 0x01 + 0x00... sum = 0x03
    const boilerQuery = Buffer.from([0x02, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03]);
    pm.handleIncomingChunk(boilerQuery);

    expect(onCommandPacket).toHaveBeenCalledTimes(1);
    expect(onCommandPacket).toHaveBeenCalledWith(
      expect.objectContaining({
        deviceId: 'heater_1',
        command: 'command_update',
        packet: boilerQuery,
      }),
    );
    expect(onUnmatchedPacket).not.toHaveBeenCalled();
  });

  it('should still emit unmatched-packet for completely unknown packets', () => {
    const pm = new ProtocolManager(protocolConfig);
    const device = new LightDevice(lightConfig, protocolConfig);
    pm.registerDevice(device);

    const onCommandPacket = vi.fn();
    const onUnmatchedPacket = vi.fn();
    pm.on('command-packet', onCommandPacket);
    pm.on('unmatched-packet', onUnmatchedPacket);

    const unknownPacket = Buffer.from([0xee, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x05]);
    pm.handleIncomingChunk(unknownPacket);

    expect(onCommandPacket).not.toHaveBeenCalled();
    expect(onUnmatchedPacket).toHaveBeenCalledTimes(1);
  });
});
