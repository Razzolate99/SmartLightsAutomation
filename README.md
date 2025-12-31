# Govee Lights Controller

A web-based and command-line interface for controlling your Govee smart lights via the official Govee Developer API. Control multiple devices, adjust colors, and manage brightness all from one simple interface.

![Govee Lights Controller](https://img.shields.io/badge/Govee-API-blue) ![Node.js](https://img.shields.io/badge/Node.js-18%2B-green) ![License](https://img.shields.io/badge/license-MIT-blue)

## Features

- 🎨 **Color Control** - Visual color picker for RGB color selection (lamp device)
- 💡 **Brightness Control** - Adjustable brightness slider (0-100%) for lamp device
- 🔌 **Power Control** - Turn devices on/off with a single click
- 🌐 **Web Interface** - Beautiful, responsive web UI for easy control
- 💻 **CLI Support** - Command-line interface for automation and scripting
- 📱 **Multi-Device Support** - Manage multiple Govee devices simultaneously
- 🎯 **Device Aliases** - Use friendly names instead of device IDs

## Prerequisites

- Node.js 18.0.0 or higher
- A Govee Developer API key ([Get one here](https://developer.govee.com/))
- Govee smart lights connected to your account

## Installation

1. Clone this repository:
```bash
git clone <your-repo-url>
cd project
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory:
```env
GOVEE_API_KEY=your_api_key_here
PORT=3000
```

4. Configure your devices in `devices.json` (see Configuration section below)

## Configuration

Edit `devices.json` to add your Govee devices with friendly aliases:

```json
{
  "led": {
    "device": "YOUR_DEVICE_ID",
    "sku": "YOUR_DEVICE_SKU"
  },
  "lightbar": {
    "device": "YOUR_DEVICE_ID",
    "sku": "YOUR_DEVICE_SKU"
  },
  "lamp": {
    "device": "YOUR_DEVICE_ID",
    "sku": "YOUR_DEVICE_SKU"
  }
}
```

To find your device IDs and SKUs, use the CLI:
```bash
node index.js list
```

## Usage

### Web Interface (Recommended)

1. Start the server:
```bash
npm run server
```

2. Open your browser to:
```
http://localhost:3000
```

3. Control your devices:
   - Click **Turn On/Off** buttons to control power
   - Use the **color picker** to set colors (lamp only)
   - Adjust the **brightness slider** (lamp only)

### Command-Line Interface

#### List all devices
```bash
node index.js list
```

#### Turn a device ON
```bash
node index.js on <alias>
```

#### Turn a device OFF
```bash
node index.js off <alias>
```

#### Examples
```bash
# Turn on the LED strip
node index.js on led

# Turn off the lamp
node index.js off lamp

# Turn on the light bar
node index.js on lightbar
```

## API Endpoints

The web server exposes the following REST API endpoints:

- `GET /api/devices` - Get list of configured devices
- `POST /api/device/:alias/on` - Turn device on
- `POST /api/device/:alias/off` - Turn device off
- `POST /api/device/:alias/color` - Set device color (requires `{r, g, b}` in body)
- `POST /api/device/:alias/brightness` - Set device brightness (requires `{brightness: 0-100}` in body)

## Project Structure

```
project/
├── server.js          # Express server and API endpoints
├── index.js           # CLI interface
├── devices.json       # Device configuration
├── public/
│   └── index.html     # Web interface
├── package.json       # Dependencies
├── .env              # Environment variables (create this)
└── README.md         # This file
```

## Technologies Used

- **Node.js** - Runtime environment
- **Express** - Web server framework
- **Govee Developer API** - Official Govee API integration
- **Vanilla JavaScript** - Frontend (no frameworks required)
- **HTML5/CSS3** - Modern, responsive UI

## Features by Device

| Device | Power Control | Color Control | Brightness Control |
|--------|--------------|---------------|-------------------|
| LED Strip | ✅ | ❌ | ❌ |
| Light Bar | ✅ | ❌ | ❌ |
| Lamp | ✅ | ✅ | ✅ |

*Note: Color and brightness controls are currently implemented for the lamp device only. Support can be extended to other devices as needed.*

## Troubleshooting

### API Key Issues
- Ensure your `.env` file contains a valid `GOVEE_API_KEY`
- Verify your API key is active in the [Govee Developer Portal](https://developer.govee.com/)

### Device Not Responding
- Check that your device is online in the Govee Home app
- Verify device ID and SKU in `devices.json` match your actual devices
- Ensure your device supports the feature you're trying to use

### Server Won't Start
- Check that port 3000 (or your configured port) is available
- Verify Node.js version is 18.0.0 or higher: `node --version`
- Ensure all dependencies are installed: `npm install`

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the [MIT License](LICENSE).

## Acknowledgments

- [Govee Developer Platform](https://developer.govee.com/) for the API
- Built with ❤️ for the Govee community

## Support

For issues, questions, or feature requests, please open an issue on GitHub.

---

**Note**: This project is not affiliated with Govee. It's an independent tool for controlling Govee devices via their official API.
