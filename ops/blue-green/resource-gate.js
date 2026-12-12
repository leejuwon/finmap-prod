"use strict";

const fs = require("node:fs");
const MiB = 1024 ** 2;

function evaluate(evidence = {}) {
  const memory = evidence.memory || {}, db = evidence.db || {}, disk = evidence.disk || {}, cpu = evidence.cpu || {};
  const known = value => Number.isFinite(value) && value >= 0;
  const start = Date.parse(evidence.overlapStartedAtUtc), end = Date.parse(evidence.overlapEndedAtUtc);
  const fields = {
    measurement: evidence.source === "ISOLATED_LINUX_MEASUREMENT" && evidence.matchesTargetCapacity === true
      && typeof evidence.overlapStartedAtUtc === "string" && evidence.overlapStartedAtUtc.endsWith("Z")
      && typeof evidence.overlapEndedAtUtc === "string" && evidence.overlapEndedAtUtc.endsWith("Z")
      && end - start >= 900000 && evidence.crawlerCycleCovered === true
      && evidence.chromiumIncluded === true && evidence.twoWebsMeasured === true && evidence.buildOutsideOrigin === true,
    memory: [memory.totalBytes, memory.minimumAvailableBytes, memory.webBluePeakPssBytes, memory.webGreenPeakPssBytes,
      memory.crawlerTreePeakPssBytes, memory.minimumEffectiveCgroupHeadroomBytes, memory.oomEvents,
      memory.fullPsiPeakAvg10Percent, memory.swapTotalBytes].every(known)
      && memory.totalBytes > 0 && memory.minimumAvailableBytes <= memory.totalBytes
      && memory.minimumAvailableBytes >= Math.max(768 * MiB, memory.totalBytes * .2)
      && memory.minimumEffectiveCgroupHeadroomBytes >= Math.max(768 * MiB, memory.totalBytes * .2)
      && memory.webBluePeakPssBytes > 0 && memory.webGreenPeakPssBytes > 0 && memory.crawlerTreePeakPssBytes > 0
      && memory.oomEvents === 0 && memory.swapTotalBytes === 0 && memory.fullPsiPeakAvg10Percent <= 1,
    db: [db.maxConnections, db.peakConnections, db.poolTimeouts].every(known)
      && db.peakConnections > 0 && db.peakConnections <= db.maxConnections - Math.max(5, Math.ceil(db.maxConnections * .15))
      && db.poolTimeouts === 0,
    disk: [disk.availableBytesBeforeStaging, disk.availableInodesBeforeStaging, disk.candidateBytes, disk.candidateInodes,
      disk.transferScratchBytes, disk.transferScratchInodes, disk.freeReserveBytes].every(known)
      && disk.activeAndRollbackAlreadyAccountedFor === true && disk.candidateBytes > 0 && disk.candidateInodes > 0
      && disk.freeReserveBytes >= 512 * MiB
      && disk.availableBytesBeforeStaging >= disk.candidateBytes + disk.transferScratchBytes + disk.freeReserveBytes
      && disk.availableInodesBeforeStaging >= disk.candidateInodes + disk.transferScratchInodes + 10000,
    cpu: known(cpu.peakOneMinutePercentOfCapacity) && cpu.peakOneMinutePercentOfCapacity <= 85
      && cpu.latencyWithinAgreedBaseline === true,
    proxy: evidence.realNginxReloadMeasured === true && evidence.reloadAndRollbackPassed === true
      && evidence.upstreamRefusals === 0 && evidence.http5xx === 0 && evidence.logCoverageVerified === true,
  };
  return { status: Object.values(fields).every(Boolean) ? "MEASURED_RESOURCE_GATE_PASSED" : "RESOURCE_GATE_NOT_PASSED",
    checks: fields };
}

if (require.main === module) {
  try {
    const [file, ...extra] = process.argv.slice(2);
    if (!file || extra.length) throw new Error();
    const output = evaluate(JSON.parse(fs.readFileSync(file, "utf8")));
    console.log(JSON.stringify(output, null, 2));
    if (output.status !== "MEASURED_RESOURCE_GATE_PASSED") process.exitCode = 1;
  } catch {
    console.log(JSON.stringify({ status: "RESOURCE_GATE_NOT_PASSED", code: "MEASURED_EVIDENCE_REQUIRED" }));
    process.exitCode = 1;
  }
}
module.exports = { evaluate };
