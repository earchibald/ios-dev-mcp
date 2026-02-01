# ios-dev-mcp

An MCP server using FastMCP 3.0 to provide iOS Simulator interaction tools. This server transforms and extends the iOS Simulator MCP tools to work with FastMCP framework, making them accessible through the Model Context Protocol for LLM-driven interactions.

## Features

- Full iOS Simulator control via MCP
- Screenshot and screen recording capabilities
- UI interaction (tap, swipe, type)
- Accessibility element inspection
- App installation and launching
- Built with FastMCP 3.0 for optimal LLM integration
- Stdio transport for easy integration with MCP clients

## Prerequisites

- Node.js 18 or later
- macOS (iOS Simulator is macOS-only)
- Xcode with iOS Simulators installed
- [Facebook IDB](https://fbidb.io/) (iOS Development Bridge) for UI interaction tools

### Installing IDB

```bash
brew tap facebook/fb
brew install idb-companion
pip3 install fb-idb
```

## Installation

```bash
npm install -g ios-dev-mcp
```

Or run directly with npx:

```bash
npx ios-dev-mcp
```

## Usage

The server runs in stdio mode by default, making it compatible with MCP clients like Claude Desktop, Cursor, and others.

### Configure with Claude Desktop

Add to your Claude Desktop configuration file (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "ios-simulator": {
      "command": "npx",
      "args": ["-y", "ios-dev-mcp"]
    }
  }
}
```

### Available Tools

- **get_booted_sim_id** - Get the ID of the currently booted iOS simulator
- **open_simulator** - Opens the iOS Simulator application
- **ui_describe_all** - Describes accessibility information for the entire screen
- **ui_tap** - Tap on the screen at specific coordinates
- **ui_type** - Input text into the simulator
- **ui_swipe** - Swipe on the screen
- **ui_describe_point** - Returns the accessibility element at given coordinates
- **ui_view** - Get a screenshot as image content (returned as base64 image)
- **screenshot** - Takes a screenshot and saves it to a file
- **record_video** - Records a video of the simulator
- **stop_recording** - Stops the simulator video recording
- **install_app** - Installs an app bundle (.app or .ipa)
- **launch_app** - Launches an app by bundle identifier

## Environment Variables

- `IDB_UDID` - Default UDID to use for IDB commands (optional)
- `IOS_SIMULATOR_MCP_DEFAULT_OUTPUT_DIR` - Default directory for screenshots and recordings (default: `~/Downloads`)

## Development

```bash
# Clone the repository
git clone https://github.com/earchibald/ios-dev-mcp.git
cd ios-dev-mcp

# Install dependencies
npm install

# Build
npm run build

# Run in development mode
npm run dev
```

## Credits

This project builds upon and transforms the tools from [ios-simulator-mcp](https://github.com/joshuayoes/ios-simulator-mcp) by Joshua Yoes, adapting them to work with FastMCP 3.0 framework.

## License

MIT

