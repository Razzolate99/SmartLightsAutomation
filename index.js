import dotenv from 'dotenv';
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';

dotenv.config();

const devices = JSON.parse(readFileSync('./devices.json', 'utf-8'));

const GOVEE_API_KEY = process.env.GOVEE_API_KEY;
const BASE_URL = 'https://openapi.api.govee.com';

async function getDevices() {
  const response = await fetch(`${BASE_URL}/router/api/v1/user/devices`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Govee-API-Key': GOVEE_API_KEY
    }
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}

async function controlDevice(device, sku, powerState) {
  const response = await fetch(`${BASE_URL}/router/api/v1/device/control`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Govee-API-Key': GOVEE_API_KEY
    },
    body: JSON.stringify({
      requestId: randomUUID(),
      payload: {
        sku: sku,
        device: device,
        capability: {
          type: 'devices.capabilities.on_off',
          instance: 'powerSwitch',
          value: powerState ? 1 : 0
        }
      }
    })
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  try {
    if (!GOVEE_API_KEY) {
      console.error('Error: GOVEE_API_KEY not found in .env file');
      process.exit(1);
    }

    switch (command) {
      case 'list': {
        console.log('Fetching your Govee devices...\n');
        const result = await getDevices();

        if (result.data && result.data.length > 0) {
          console.log(`Found ${result.data.length} device(s):\n`);
          result.data.forEach((device, index) => {
            console.log(`${index + 1}. ${device.deviceName}`);
            console.log(`   Device ID: ${device.device}`);
            console.log(`   Model (SKU): ${device.sku}`);
            console.log('');
          });
        } else {
          console.log('No devices found.');
        }
        break;
      }

      case 'on': {
        const input = args[1];
        let deviceId, sku;

        if (devices[input]) {
          deviceId = devices[input].device;
          sku = devices[input].sku;
          console.log(`Turning ${input} ON...`);
        } else {
          deviceId = input;
          sku = args[2];
          if (!deviceId || !sku) {
            console.error('Usage: node index.js on <alias>');
            console.error('   or: node index.js on <device-id> <sku>');
            console.error('\nAvailable aliases:', Object.keys(devices).join(', '));
            process.exit(1);
          }
          console.log('Turning device ON...');
        }

        await controlDevice(deviceId, sku, true);
        console.log('Device turned ON successfully!');
        break;
      }

      case 'off': {
        const input = args[1];
        let deviceId, sku;

        if (devices[input]) {
          deviceId = devices[input].device;
          sku = devices[input].sku;
          console.log(`Turning ${input} OFF...`);
        } else {
          deviceId = input;
          sku = args[2];
          if (!deviceId || !sku) {
            console.error('Usage: node index.js off <alias>');
            console.error('   or: node index.js off <device-id> <sku>');
            console.error('\nAvailable aliases:', Object.keys(devices).join(', '));
            process.exit(1);
          }
          console.log('Turning device OFF...');
        }

        await controlDevice(deviceId, sku, false);
        console.log('Device turned OFF successfully!');
        break;
      }

      default: {
        console.log('Govee Lights CLI\n');
        console.log('Usage:');
        console.log('  node index.js list         - List all your devices');
        console.log('  node index.js on <alias>   - Turn a device ON');
        console.log('  node index.js off <alias>  - Turn a device OFF');
        console.log('\nAvailable aliases:', Object.keys(devices).join(', '));
        console.log('\nExamples:');
        console.log('  node index.js list');
        console.log('  node index.js on led');
        console.log('  node index.js off lamp');
        break;
      }
    }
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

main();
