#!/usr/bin/env node
import { FastMCP } from "fastmcp";
import { z } from "zod";
import { execFile, spawn } from "child_process";
import { promisify } from "util";
import { join } from "path";
import { homedir } from "os";

const execFileAsync = promisify(execFile);

// Initialize FastMCP server
const mcp = new FastMCP({
  name: "ios-simulator-mcp",
  version: "1.0.0",
});

// Helper function to get default output directory
function getDefaultOutputDir(): string {
  return process.env.IOS_SIMULATOR_MCP_DEFAULT_OUTPUT_DIR || join(homedir(), "Downloads");
}

// Helper function to validate and sanitize UDID
function sanitizeUdid(udid?: string): string | undefined {
  if (!udid) {
    return process.env.IDB_UDID;
  }
  // UUID format: 8-4-4-4-12 hexadecimal characters
  const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
  if (!uuidRegex.test(udid)) {
    throw new Error("Invalid UDID format. Expected UUID format: 8-4-4-4-12 hexadecimal characters");
  }
  return udid;
}

// Tool: Get booted simulator ID
mcp.addTool({
  name: "get_booted_sim_id",
  description: "Get the ID of the currently booted iOS simulator",
  parameters: z.object({}),
  execute: async () => {
    try {
      const { stdout } = await execFileAsync("xcrun", [
        "simctl",
        "list",
        "devices",
        "booted",
        "-j"
      ]);
      const data = JSON.parse(stdout);
      
      // Find booted device
      for (const runtime in data.devices) {
        const devices = data.devices[runtime];
        const booted = devices.find((d: any) => d.state === "Booted");
        if (booted) {
          return {
            content: [{
              type: "text",
              text: `Booted simulator ID: ${booted.udid}\nName: ${booted.name}\nRuntime: ${runtime}`
            }]
          };
        }
      }
      
      return {
        content: [{
          type: "text",
          text: "No booted simulator found"
        }]
      };
    } catch (error) {
      throw new Error(`Failed to get booted simulator: ${error}`);
    }
  },
});

// Tool: Open simulator
mcp.addTool({
  name: "open_simulator",
  description: "Opens the iOS Simulator application",
  parameters: z.object({}),
  execute: async () => {
    try {
      await execFileAsync("open", ["-a", "Simulator"]);
      return {
        content: [{
          type: "text",
          text: "iOS Simulator opened successfully"
        }]
      };
    } catch (error) {
      throw new Error(`Failed to open simulator: ${error}`);
    }
  },
});

// Tool: UI describe all
mcp.addTool({
  name: "ui_describe_all",
  description: "Describes accessibility information for the entire screen in the iOS Simulator",
  parameters: z.object({
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      const cmdArgs = ["ui", "describe-all"];
      if (targetUdid) {
        cmdArgs.push("--udid", targetUdid);
      }
      
      const { stdout } = await execFileAsync("idb", cmdArgs);
      return {
        content: [{
          type: "text",
          text: stdout
        }]
      };
    } catch (error) {
      throw new Error(`Failed to describe UI: ${error}`);
    }
  },
});

// Tool: UI tap
mcp.addTool({
  name: "ui_tap",
  description: "Tap on the screen in the iOS Simulator",
  parameters: z.object({
    x: z.number().describe("The x-coordinate"),
    y: z.number().describe("The y-coordinate"),
    duration: z.string().optional().describe("Press duration in seconds (decimal numbers allowed)"),
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      const cmdArgs = ["ui", "tap", String(args.x), String(args.y)];
      if (args.duration) {
        cmdArgs.push("--duration", args.duration);
      }
      if (targetUdid) {
        cmdArgs.push("--udid", targetUdid);
      }
      
      await execFileAsync("idb", cmdArgs);
      return {
        content: [{
          type: "text",
          text: `Tapped at coordinates (${args.x}, ${args.y})`
        }]
      };
    } catch (error) {
      throw new Error(`Failed to tap: ${error}`);
    }
  },
});

// Tool: UI type
mcp.addTool({
  name: "ui_type",
  description: "Input text into the iOS Simulator",
  parameters: z.object({
    text: z.string().describe("Text to input. Format: ASCII printable characters only"),
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      const cmdArgs = ["ui", "text", args.text];
      if (targetUdid) {
        cmdArgs.push("--udid", targetUdid);
      }
      
      await execFileAsync("idb", cmdArgs);
      return {
        content: [{
          type: "text",
          text: `Text "${args.text}" entered successfully`
        }]
      };
    } catch (error) {
      throw new Error(`Failed to type text: ${error}`);
    }
  },
});

// Tool: UI swipe
mcp.addTool({
  name: "ui_swipe",
  description: "Swipe on the screen in the iOS Simulator",
  parameters: z.object({
    x_start: z.number().describe("The starting x-coordinate"),
    y_start: z.number().describe("The starting y-coordinate"),
    x_end: z.number().describe("The ending x-coordinate"),
    y_end: z.number().describe("The ending y-coordinate"),
    delta: z.number().optional().describe("The size of each step in the swipe (default is 1)"),
    duration: z.string().optional().describe("Swipe duration in seconds (decimal numbers allowed)"),
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      const cmdArgs = ["ui", "swipe", String(args.x_start), String(args.y_start), String(args.x_end), String(args.y_end)];
      if (args.delta) {
        cmdArgs.push("--delta", String(args.delta));
      }
      if (args.duration) {
        cmdArgs.push("--duration", args.duration);
      }
      if (targetUdid) {
        cmdArgs.push("--udid", targetUdid);
      }
      
      await execFileAsync("idb", cmdArgs);
      return {
        content: [{
          type: "text",
          text: `Swiped from (${args.x_start}, ${args.y_start}) to (${args.x_end}, ${args.y_end})`
        }]
      };
    } catch (error) {
      throw new Error(`Failed to swipe: ${error}`);
    }
  },
});

// Tool: UI describe point
mcp.addTool({
  name: "ui_describe_point",
  description: "Returns the accessibility element at given co-ordinates on the iOS Simulator's screen",
  parameters: z.object({
    x: z.number().describe("The x-coordinate"),
    y: z.number().describe("The y-coordinate"),
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      const cmdArgs = ["ui", "describe-point", String(args.x), String(args.y)];
      if (targetUdid) {
        cmdArgs.push("--udid", targetUdid);
      }
      
      const { stdout } = await execFileAsync("idb", cmdArgs);
      return {
        content: [{
          type: "text",
          text: stdout
        }]
      };
    } catch (error) {
      throw new Error(`Failed to describe point: ${error}`);
    }
  },
});

// Tool: UI view (screenshot as image content)
mcp.addTool({
  name: "ui_view",
  description: "Get the image content of a compressed screenshot of the current simulator view",
  parameters: z.object({
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      const cmdArgs = ["ui", "screenshot"];
      if (targetUdid) {
        cmdArgs.push("--udid", targetUdid);
      }
      
      const { stdout } = await execFileAsync("idb", cmdArgs, { encoding: 'buffer' });
      const base64Image = stdout.toString('base64');
      
      return {
        content: [{
          type: "image",
          data: base64Image,
          mimeType: "image/png"
        }]
      };
    } catch (error) {
      throw new Error(`Failed to get UI view: ${error}`);
    }
  },
});

// Tool: Screenshot
mcp.addTool({
  name: "screenshot",
  description: "Takes a screenshot of the iOS Simulator",
  parameters: z.object({
    output_path: z.string().describe("File path where the screenshot will be saved. If relative, it uses the directory specified by the IOS_SIMULATOR_MCP_DEFAULT_OUTPUT_DIR env var, or ~/Downloads if not set."),
    type: z.enum(["png", "tiff", "bmp", "gif", "jpeg"]).optional().describe("Image format (png, tiff, bmp, gif, or jpeg). Default is png."),
    display: z.enum(["internal", "external"]).optional().describe("Display to capture (internal or external). Default depends on device type."),
    mask: z.enum(["ignored", "alpha", "black"]).optional().describe("For non-rectangular displays, handle the mask by policy (ignored, alpha, or black)"),
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      
      // Handle relative paths
      let fullPath = args.output_path;
      if (!args.output_path.startsWith('/')) {
        fullPath = join(getDefaultOutputDir(), args.output_path);
      }
      
      const cmdArgs = ["simctl", "io"];
      if (targetUdid) {
        cmdArgs.push(targetUdid);
      } else {
        cmdArgs.push("booted");
      }
      
      cmdArgs.push("screenshot");
      if (args.type) {
        cmdArgs.push(`--type=${args.type}`);
      }
      if (args.display) {
        cmdArgs.push(`--display=${args.display}`);
      }
      if (args.mask) {
        cmdArgs.push(`--mask=${args.mask}`);
      }
      cmdArgs.push(fullPath);
      
      await execFileAsync("xcrun", cmdArgs);
      return {
        content: [{
          type: "text",
          text: `Screenshot saved to: ${fullPath}`
        }]
      };
    } catch (error) {
      throw new Error(`Failed to take screenshot: ${error}`);
    }
  },
});

// Tool: Record video
mcp.addTool({
  name: "record_video",
  description: "Records a video of the iOS Simulator using simctl directly",
  parameters: z.object({
    output_path: z.string().optional().describe("Optional output path. If not provided, a default name will be used. The file will be saved in the directory specified by IOS_SIMULATOR_MCP_DEFAULT_OUTPUT_DIR or in ~/Downloads if the environment variable is not set."),
    codec: z.enum(["h264", "hevc"]).optional().describe("Specifies the codec type: 'h264' or 'hevc'. Default is 'hevc'."),
    display: z.enum(["internal", "external"]).optional().describe("Display to capture: 'internal' or 'external'. Default depends on device type."),
    mask: z.enum(["ignored", "alpha", "black"]).optional().describe("For non-rectangular displays, handle the mask by policy: 'ignored', 'alpha', or 'black'."),
    force: z.boolean().optional().describe("Force the output file to be written to, even if the file already exists.")
  }),
  execute: async (args) => {
    try {
      // Generate default filename if not provided
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = args.output_path || `sim-recording-${timestamp}.mov`;
      
      // Handle relative paths
      let fullPath = filename;
      if (!filename.startsWith('/')) {
        fullPath = join(getDefaultOutputDir(), filename);
      }
      
      const cmdArgs = ["simctl", "io", "booted", "recordVideo"];
      if (args.codec) {
        cmdArgs.push(`--codec=${args.codec}`);
      }
      if (args.display) {
        cmdArgs.push(`--display=${args.display}`);
      }
      if (args.mask) {
        cmdArgs.push(`--mask=${args.mask}`);
      }
      if (args.force) {
        cmdArgs.push("--force");
      }
      cmdArgs.push(fullPath);
      
      // Start recording in background using spawn (secure)
      const childProcess = spawn("xcrun", cmdArgs, {
        detached: true,
        stdio: 'ignore'
      });
      childProcess.unref(); // Allow process to continue independently
      
      return {
        content: [{
          type: "text",
          text: `Started recording video to: ${fullPath}\nUse stop_recording tool to stop the recording.`
        }]
      };
    } catch (error) {
      throw new Error(`Failed to start recording: ${error}`);
    }
  },
});

// Tool: Stop recording
mcp.addTool({
  name: "stop_recording",
  description: "Stops the simulator video recording using killall",
  parameters: z.object({}),
  execute: async () => {
    try {
      await execFileAsync("killall", ["simctl"]);
      return {
        content: [{
          type: "text",
          text: "Video recording stopped successfully"
        }]
      };
    } catch (error) {
      // killall returns error if no process found, which is ok
      return {
        content: [{
          type: "text",
          text: "No active recording found or recording stopped"
        }]
      };
    }
  },
});

// Tool: Install app
mcp.addTool({
  name: "install_app",
  description: "Installs an app bundle (.app or .ipa) on the iOS Simulator",
  parameters: z.object({
    app_path: z.string().describe("Path to the app bundle (.app directory or .ipa file) to install"),
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      
      const cmdArgs = ["simctl", "install"];
      if (targetUdid) {
        cmdArgs.push(targetUdid);
      } else {
        cmdArgs.push("booted");
      }
      cmdArgs.push(args.app_path);
      
      await execFileAsync("xcrun", cmdArgs);
      return {
        content: [{
          type: "text",
          text: `App installed successfully from: ${args.app_path}`
        }]
      };
    } catch (error) {
      throw new Error(`Failed to install app: ${error}`);
    }
  },
});

// Tool: Launch app
mcp.addTool({
  name: "launch_app",
  description: "Launches an app on the iOS Simulator by bundle identifier",
  parameters: z.object({
    bundle_id: z.string().describe("Bundle identifier of the app to launch (e.g., com.apple.mobilesafari)"),
    terminate_running: z.boolean().optional().describe("Terminate the app if it is already running before launching"),
    udid: z.string().optional().describe("Udid of target, can also be set with the IDB_UDID env var. Format: UUID (8-4-4-4-12 hexadecimal characters)")
  }),
  execute: async (args) => {
    try {
      const targetUdid = sanitizeUdid(args.udid);
      
      // Terminate if requested
      if (args.terminate_running) {
        const terminateArgs = ["simctl", "terminate"];
        if (targetUdid) {
          terminateArgs.push(targetUdid);
        } else {
          terminateArgs.push("booted");
        }
        terminateArgs.push(args.bundle_id);
        
        try {
          await execFileAsync("xcrun", terminateArgs);
        } catch (err) {
          // Ignore errors if app is not running
        }
      }
      
      const cmdArgs = ["simctl", "launch"];
      if (targetUdid) {
        cmdArgs.push(targetUdid);
      } else {
        cmdArgs.push("booted");
      }
      cmdArgs.push(args.bundle_id);
      
      const { stdout } = await execFileAsync("xcrun", cmdArgs);
      return {
        content: [{
          type: "text",
          text: `App launched: ${args.bundle_id}\n${stdout}`
        }]
      };
    } catch (error) {
      throw new Error(`Failed to launch app: ${error}`);
    }
  },
});

// Start the server
mcp.start({
  transportType: "stdio",
});
