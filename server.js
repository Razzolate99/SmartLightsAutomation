import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

const devices = JSON.parse(readFileSync('./devices.json', 'utf-8'));
const GOVEE_API_KEY = process.env.GOVEE_API_KEY;
const BASE_URL = 'https://openapi.api.govee.com';

app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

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

  return await response.json();
}

async function controlDeviceColor(device, sku, r, g, b) {
  const rInt = parseInt(r);
  const gInt = parseInt(g);
  const bInt = parseInt(b);
  
  // Try different formats in order of likelihood
  const formats = [
    {
      name: 'color_setting object',
      capability: {
        type: 'devices.capabilities.color_setting',
        instance: 'colorRgb',
        value: { r: rInt, g: gInt, b: bInt }
      }
    },
    {
      name: 'colorRgb object',
      capability: {
        type: 'devices.capabilities.colorRgb',
        instance: 'colorRgb',
        value: { r: rInt, g: gInt, b: bInt }
      }
    },
    {
      name: 'colorRgb integer',
      capability: {
        type: 'devices.capabilities.colorRgb',
        instance: 'colorRgb',
        value: (rInt << 16) | (gInt << 8) | bInt
      }
    },
    {
      name: 'color object',
      capability: {
        type: 'devices.capabilities.color',
        instance: 'color',
        value: { r: rInt, g: gInt, b: bInt }
      }
    },
    {
      name: 'color integer',
      capability: {
        type: 'devices.capabilities.color',
        instance: 'color',
        value: (rInt << 16) | (gInt << 8) | bInt
      }
    }
  ];

  for (const format of formats) {
    const requestBody = {
      requestId: randomUUID(),
      payload: {
        sku: sku,
        device: device,
        capability: format.capability
      }
    };

    console.log(`Trying ${format.name}:`, JSON.stringify(requestBody, null, 2));

    try {
      const response = await fetch(`${BASE_URL}/router/api/v1/device/control`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Govee-API-Key': GOVEE_API_KEY
        },
        body: JSON.stringify(requestBody)
      });

      const responseData = await response.json();
      console.log(`API Response (${format.name}):`, JSON.stringify(responseData, null, 2));
      console.log(`Response Status: ${response.status}, Response OK: ${response.ok}`);

      // Check if successful - Govee API typically returns code 200 on success
      // Also check for status 200 and look for success indicators
      const isSuccess = response.ok && response.status === 200 && 
        (responseData.code === 200 || 
         responseData.code === undefined || 
         responseData.statusCode === 200 ||
         (responseData.message && responseData.message.toLowerCase().includes('success')) ||
         (responseData.data && responseData.data.status === 'success'));

      if (isSuccess) {
        console.log(`✓ Success with ${format.name}!`);
        return responseData;
      }

      // If we get a specific error that's not about format, throw it
      if (responseData.code && responseData.code !== 200 && responseData.message) {
        // Don't continue trying if it's a clear error (like device not found, invalid API key)
        const errorMsg = responseData.message.toLowerCase();
        if (!errorMsg.includes('capability') && 
            !errorMsg.includes('format') && 
            !errorMsg.includes('unsupported') &&
            !errorMsg.includes('invalid parameter')) {
          throw new Error(`API Error: ${responseData.message || responseData.code}`);
        }
      }
    } catch (error) {
      console.error(`Error with ${format.name}:`, error.message);
      // Continue to next format unless it's a network error
      if (!error.message.includes('fetch')) {
        throw error;
      }
    }
  }

  throw new Error('All color format attempts failed. Check server logs for details.');
}

app.get('/api/devices', (req, res) => {
  res.json(devices);
});

app.post('/api/device/:alias/on', async (req, res) => {
  try {
    const { alias } = req.params;

    if (!devices[alias]) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const device = devices[alias];
    await controlDevice(device.device, device.sku, true);

    res.json({ success: true, message: `${alias} turned ON` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/device/:alias/off', async (req, res) => {
  try {
    const { alias } = req.params;

    if (!devices[alias]) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const device = devices[alias];
    await controlDevice(device.device, device.sku, false);

    res.json({ success: true, message: `${alias} turned OFF` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

async function controlDeviceBrightness(device, sku, brightness) {
  const brightnessInt = parseInt(brightness);
  
  // Clamp brightness to valid range (0-100)
  const clampedBrightness = Math.max(0, Math.min(100, brightnessInt));
  
  const requestBody = {
    requestId: randomUUID(),
    payload: {
      sku: sku,
      device: device,
      capability: {
        type: 'devices.capabilities.range',
        instance: 'brightness',
        value: clampedBrightness
      }
    }
  };

  console.log(`Setting brightness to ${clampedBrightness}%:`, JSON.stringify(requestBody, null, 2));

  const response = await fetch(`${BASE_URL}/router/api/v1/device/control`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Govee-API-Key': GOVEE_API_KEY
    },
    body: JSON.stringify(requestBody)
  });

  const responseData = await response.json();
  console.log(`API Response (brightness):`, JSON.stringify(responseData, null, 2));

  if (!response.ok || responseData.code !== 200) {
    throw new Error(`API Error: ${response.status} ${response.statusText} - ${JSON.stringify(responseData)}`);
  }

  return responseData;
}

app.post('/api/device/:alias/color', async (req, res) => {
  try {
    const { alias } = req.params;
    const { r, g, b } = req.body;

    console.log(`Color request for ${alias}:`, { r, g, b });

    if (!devices[alias]) {
      return res.status(404).json({ error: 'Device not found' });
    }

    if (r === undefined || g === undefined || b === undefined) {
      return res.status(400).json({ error: 'Missing color values. Expected {r, g, b}' });
    }

    const device = devices[alias];
    const result = await controlDeviceColor(device.device, device.sku, r, g, b);

    res.json({ success: true, message: `${alias} color set to RGB(${r}, ${g}, ${b})`, apiResponse: result });
  } catch (error) {
    console.error('Color control error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/device/:alias/brightness', async (req, res) => {
  try {
    const { alias } = req.params;
    const { brightness } = req.body;

    console.log(`Brightness request for ${alias}:`, { brightness });

    if (!devices[alias]) {
      return res.status(404).json({ error: 'Device not found' });
    }

    if (brightness === undefined) {
      return res.status(400).json({ error: 'Missing brightness value. Expected {brightness: 0-100}' });
    }

    const brightnessNum = parseInt(brightness);
    if (isNaN(brightnessNum) || brightnessNum < 0 || brightnessNum > 100) {
      return res.status(400).json({ error: 'Invalid brightness value. Expected 0-100' });
    }

    const device = devices[alias];
    const result = await controlDeviceBrightness(device.device, device.sku, brightnessNum);

    res.json({ success: true, message: `${alias} brightness set to ${brightnessNum}%`, apiResponse: result });
  } catch (error) {
    console.error('Brightness control error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Govee Lights Server running at http://localhost:${PORT}`);
  console.log(`Open your browser to control your lights!`);
});
