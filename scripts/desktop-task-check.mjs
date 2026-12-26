// Runs the scheduled-task launch that `open` uses from a remote Windows shell, on a real Windows,
// with a harmless command instead of a terminal window. It checks that the task registers, may
// start on battery, is always removed, and that a launch that fails says why in plain words.
//   node scripts/desktop-task-check.mjs
import { spawnSync } from "node:child_process";
import { encodedCommand, interactiveTaskScript } from "../hooks/core.mjs";

let failed = 0;
const check = (what, isOk, more = "") => {
  console.log(`${isOk ? "PASS" : "FAIL"} ${what}${isOk || !more ? "" : `: ${more}`}`);
  failed += isOk ? 0 : 1;
};
const powershell = (script) => spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", encodedCommand(script)], { encoding: "utf8", timeout: 120_000 });

// The script as the plugin runs it, plus one line that prints the task's settings before it starts.
const SHOW = "  $s = (Get-ScheduledTask -TaskName $name).Settings; [Console]::Out.WriteLine('battery: ' + $s.DisallowStartIfOnBatteries + ' ' + $s.StopIfGoingOnBatteries)\n";
for (const code of [0, 3]) {
  const ran = powershell(interactiveTaskScript(["exit", String(code)]).replace("  Start-ScheduledTask", () => `${SHOW}  Start-ScheduledTask`));
  const err = ran.stderr.trim();
  console.log(`exit ${code}: launch exit ${ran.status}${err ? `, ${err}` : ""}`);
  check("the task registers and may run on battery", ran.stdout.includes("battery: False False"), ran.stdout + err);
  const isUnstarted = ran.status === 1 && err === "the desktop did not start it. Is anyone signed in at the computer?";
  const isExpected = code === 0 ? ran.status === 0 : ran.status === 1 && err.includes(`(task result ${code}). Windows Terminal may be missing.`);
  check("the outcome is said as it is", isExpected || isUnstarted, `exit ${ran.status}, ${err}`);
}
const left = powershell("[Console]::Out.Write(@(Get-ScheduledTask | Where-Object TaskName -like 'crosstalk-open-*').Count)");
check("no task is left behind", left.stdout.trim() === "0", left.stdout + left.stderr);
process.exit(failed ? 1 : 0);
