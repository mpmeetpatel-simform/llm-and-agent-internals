import React, { useState } from "react";
import { Box, Text, useApp, useInput } from "ink";
import { withFullScreen } from "fullscreen-ink";
import { FullScreenBox } from "fullscreen-ink";
import { useScreenSize } from "fullscreen-ink";
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { log } from "./src/shared/log";

const ROOT_DIR = import.meta.dir;
const SRC_DIR = join(ROOT_DIR, "src");

// ── Types ────────────────────────────────────────────────────────

interface DirEntry {
  name: string;
  path: string;
  isDir: boolean;
  children?: DirEntry[];
}

interface PickerProps {
  onSelect: (filePath: string) => void;
}

// ── File System Scanner ──────────────────────────────────────────

function scanDir(dir: string): DirEntry[] {
  try {
    const entries: DirEntry[] = [];

    for (const name of readdirSync(dir)) {
      if (name.startsWith(".") || name === "node_modules" || name === "shared") continue;

      const fullPath = join(dir, name);
      const stat = statSync(fullPath);

      if (stat.isDirectory()) {
        const children = scanDir(fullPath);
        if (children.length === 0) continue;
        entries.push({ name, path: fullPath, isDir: true, children });
      } else if (name.endsWith(".ts") || name.endsWith(".tsx")) {
        entries.push({ name, path: fullPath, isDir: false });
      }
    }

    return entries.sort((a, b) => {
      if (a.isDir && !b.isDir) return -1;
      if (!a.isDir && b.isDir) return 1;
      return a.name.localeCompare(b.name);
    });
  } catch {
    return [];
  }
}

function countFiles(entries: DirEntry[]): number {
  let count = 0;
  for (const entry of entries) {
    if (entry.isDir && entry.children) count += countFiles(entry.children);
    else count++;
  }
  return count;
}

// ── App ──────────────────────────────────────────────────────────

function PickerApp({ onSelect }: PickerProps) {
  const { exit } = useApp();
  const { height } = useScreenSize();

  const [dirStack, setDirStack] = useState<DirEntry[][]>([scanDir(SRC_DIR)]);
  const [pathStack, setPathStack] = useState<string[]>(["src"]);
  const [cursor, setCursor] = useState(0);

  const currentEntries = dirStack[dirStack.length - 1]!;
  const currentPath = pathStack.join(" / ");
  const maxVisible = Math.max(height - 12, 5);

  const scrollOffset = Math.max(
    0,
    Math.min(cursor - Math.floor(maxVisible / 2), currentEntries.length - maxVisible),
  );
  const visibleEntries = currentEntries.slice(scrollOffset, scrollOffset + maxVisible);

  useInput((input, key) => {
    if (input === "q" || (key.ctrl && input === "c")) {
      exit();
      return;
    }

    if (key.upArrow || input === "k") {
      setCursor((prev) => Math.max(0, prev - 1));
    } else if (key.downArrow || input === "j") {
      setCursor((prev) => Math.min(currentEntries.length - 1, prev + 1));
    } else if (key.return || key.rightArrow || input === "l") {
      const entry = currentEntries[cursor];
      if (!entry) return;

      if (entry.isDir && entry.children) {
        setDirStack([...dirStack, entry.children]);
        setPathStack([...pathStack, entry.name]);
        setCursor(0);
      } else if (!entry.isDir) {
        onSelect(relative(ROOT_DIR, entry.path));
        exit();
      }
    } else if (key.leftArrow || key.backspace || key.delete || input === "h") {
      if (dirStack.length > 1) {
        setDirStack(dirStack.slice(0, -1));
        setPathStack(pathStack.slice(0, -1));
        setCursor(0);
      }
    }
  });

  // ── Browser View ─────────────────────────────────────────────

  return (
    <FullScreenBox flexDirection="column">
      {/* Header */}
      <Box borderStyle="double" borderColor="cyan" paddingX={1} justifyContent="space-between">
        <Text bold color="cyan">
          {" "}
          mini-opencode
        </Text>
        <Text dimColor>LLM Tool Calling Tutorials</Text>
      </Box>

      {/* Breadcrumb */}
      <Box paddingX={2} paddingY={1}>
        <Text color="gray">{currentPath}</Text>
      </Box>

      {/* File List */}
      <Box flexDirection="column" paddingX={1} flexGrow={1}>
        {currentEntries.length === 0 ? (
          <Box paddingX={2}>
            <Text dimColor>Empty directory</Text>
          </Box>
        ) : (
          visibleEntries.map((entry, i) => {
            const realIndex = scrollOffset + i;
            const isSelected = realIndex === cursor;

            return (
              <Box key={`${realIndex}-${entry.path}`} paddingX={1}>
                <Text
                  color={isSelected ? "black" : undefined}
                  backgroundColor={isSelected ? "cyan" : undefined}
                  bold={isSelected}
                >
                  {isSelected ? " > " : "   "}
                  {entry.isDir ? `  ${entry.name}/` : `  ${entry.name}`}
                  {entry.isDir && entry.children ? `  (${countFiles(entry.children)} files)` : ""}
                  {"  "}
                </Text>
              </Box>
            );
          })
        )}

        {currentEntries.length > maxVisible && (
          <Box paddingX={2} marginTop={1}>
            <Text dimColor>
              {scrollOffset + maxVisible < currentEntries.length ? "  more below" : ""}
              {scrollOffset > 0 ? "  more above" : ""}
            </Text>
          </Box>
        )}
      </Box>

      {/* Footer */}
      <Box borderStyle="single" borderColor="gray" paddingX={1} justifyContent="space-between">
        <Text>
          <Text dimColor>
            <Text bold color="white">
              arrows/hjkl
            </Text>{" "}
            navigate{" "}
          </Text>
          <Text dimColor>
            <Text bold color="white">
              enter/l
            </Text>{" "}
            run{" "}
          </Text>
          <Text dimColor>
            <Text bold color="white">
              backspace/h
            </Text>{" "}
            back{" "}
          </Text>
          <Text dimColor>
            <Text bold color="white">
              q
            </Text>{" "}
            quit
          </Text>
        </Text>
        <Text dimColor>
          {cursor + 1}/{currentEntries.length}
        </Text>
      </Box>
    </FullScreenBox>
  );
}

// ── Entry Point ──────────────────────────────────────────────────

async function showPicker(): Promise<string | null> {
  let selectedFile: string | null = null;

  const ink = withFullScreen(<PickerApp onSelect={(filePath) => (selectedFile = filePath)} />);
  await ink.start();
  await ink.waitUntilExit();

  return selectedFile;
}

async function runSelectedFile(relativePath: string): Promise<void> {
  const absolutePath = join(ROOT_DIR, relativePath);
  const canSetRaw = stdin.isTTY && typeof stdin.setRawMode === "function";

  // Ink/picker can leave stdin in raw mode. Child tutorials that prompt
  // for line input need cooked mode while they run.
  if (canSetRaw) stdin.setRawMode(false);
  // Keep stdin flowing so child process prompts can read input reliably.
  if (stdin.isPaused()) stdin.resume();

  log.divider();
  log.hint(`Running tutorial: ${relativePath}`);
  log.hint("Press Ctrl+C inside the tutorial to stop early.");

  const child = Bun.spawn(["bun", absolutePath], {
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
    env: process.env,
  });

  const exitCode = await child.exited;
  if (exitCode === 0) {
    log.success("Tutorial finished successfully.");
  } else {
    log.error(`Tutorial exited with code ${exitCode}.`);
  }
  log.divider();

  // Make sure stdin is ready for the picker's next prompt.
  if (stdin.isPaused()) stdin.resume();
  // Restore raw mode for picker navigation.
  if (canSetRaw) stdin.setRawMode(true);
}

async function waitForEnter(): Promise<void> {
  const rl = createInterface({ input: stdin, output: stdout });
  await rl.question("Press Enter to return to picker (Ctrl+C to quit)...");
  rl.close();
}

while (true) {
  const selected = await showPicker();
  if (!selected) break;

  await runSelectedFile(selected);
  await waitForEnter();
}
